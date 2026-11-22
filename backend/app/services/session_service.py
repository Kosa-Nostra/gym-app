"""
Сервис тренировочных сессий — жизненный цикл тренировки и авторегуляция.
"""

from datetime import datetime, timezone
from uuid import uuid4

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.exercise import Exercise
from app.models.session import WorkoutSession
from app.models.session_set import SessionSet, SetType
from app.models.user import User
from app.models.workout import Workout
from app.models.workout_exercise import WorkoutExercise
from app.schemas.session import (
    AddExerciseToSessionRequest,
    AddSetToExerciseRequest,
    CompleteSetResponse,
    CompleteSetResultData,
    CompleteSetSchema,
    SessionListResponse,
    SessionResponse,
    SessionSetResponse,
    SessionUpdateRequest,
    SwapExerciseInSessionRequest,
)
from app.services.math_engine import (
    E1RMUnreliableError,
    autoregulate_weight,
    calc_e1rm,
    detect_deload,
    is_hard_set,
)


async def start_session(
    db: AsyncSession,
    user_id: str,
    workout_id: str | None = None,
) -> SessionResponse:
    """
    Начать новую тренировочную сессию.
    Если передан workout_id, автоматически генерируются подходы (SessionSet)
    на основе упражнений из шаблона тренировки.
    """
    # Создать сессию
    session = WorkoutSession(
        id=str(uuid4()),
        user_id=user_id,
        workout_id=workout_id,
        start_time=datetime.now(timezone.utc),
        is_completed=False,
        total_tonnage=0.0,
        hard_sets_count=0,
    )
    db.add(session)
    await db.flush()

    if workout_id:
        # Загрузить упражнения шаблона тренировки
        we_stmt = (
            select(WorkoutExercise)
            .where(WorkoutExercise.workout_id == workout_id)
            .order_by(WorkoutExercise.order_index)
        )
        we_result = await db.execute(we_stmt)
        workout_exercises = we_result.scalars().all()

        set_order = 0
        for we in workout_exercises:
            # Базовый вес: если target_intensity_pct задан, используем 80 кг как базу, или 60 кг
            base_weight = 80.0 if we.target_intensity_pct is None else round(we.target_intensity_pct, 1)

            for _ in range(we.target_sets_count):
                set_order += 1
                new_set = SessionSet(
                    id=str(uuid4()),
                    session_id=session.id,
                    exercise_id=we.exercise_id,
                    set_order=set_order,
                    set_type=SetType.work.value,
                    plan_weight=base_weight,
                    plan_reps=we.target_reps,
                    plan_rpe=float(we.target_rpe),
                    is_completed=False,
                )
                db.add(new_set)

        await db.flush()

    await db.commit()
    return await get_session(db, session.id, user_id)


async def get_session(
    db: AsyncSession,
    session_id: str,
    user_id: str,
) -> SessionResponse:
    """Получить данные сессии со всеми подходами и названиями упражнений."""
    stmt = (
        select(WorkoutSession)
        .options(selectinload(WorkoutSession.sets))
        .where(
            WorkoutSession.id == session_id,
            WorkoutSession.user_id == user_id,
        )
    )
    result = await db.execute(stmt)
    session = result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Тренировочная сессия не найдена",
        )

    # Загружаем сеты напрямую из БД, гарантируя 100% актуальные данные
    sets_stmt = (
        select(SessionSet)
        .where(SessionSet.session_id == session.id)
        .order_by(SessionSet.set_order)
    )
    actual_sets = (await db.execute(sets_stmt)).scalars().all()

    # Загружаем названия упражнений
    ex_ids = {s.exercise_id for s in actual_sets}
    exercises_map: dict[str, str] = {}
    if ex_ids:
        ex_stmt = select(Exercise).where(Exercise.id.in_(ex_ids))
        ex_result = await db.execute(ex_stmt)
        for ex in ex_result.scalars().all():
            exercises_map[ex.id] = ex.name

    set_responses: list[SessionSetResponse] = []
    for s in actual_sets:
        set_dict = {
            "id": s.id,
            "session_id": s.session_id,
            "exercise_id": s.exercise_id,
            "exercise_name": exercises_map.get(s.exercise_id, "Упражнение"),
            "set_order": s.set_order,
            "set_type": s.set_type,
            "plan_weight": float(s.plan_weight),
            "plan_reps": s.plan_reps,
            "plan_rpe": float(s.plan_rpe),
            "fact_weight": float(s.fact_weight) if s.fact_weight is not None else None,
            "fact_reps": s.fact_reps,
            "fact_rpe": float(s.fact_rpe) if s.fact_rpe else None,
            "fact_rir": float(s.fact_rir) if s.fact_rir is not None else None,
            "delta_rpe": float(s.delta_rpe) if s.delta_rpe is not None else None,
            "computed_e1rm": float(s.computed_e1rm) if s.computed_e1rm is not None else None,
            "recommended_next_weight": float(s.recommended_next_weight) if s.recommended_next_weight is not None else None,
            "is_completed": s.is_completed,
            "completed_at": s.completed_at,
        }
        set_responses.append(SessionSetResponse.model_validate(set_dict))

    return SessionResponse(
        id=session.id,
        user_id=session.user_id,
        workout_id=session.workout_id,
        start_time=session.start_time,
        end_time=session.end_time,
        is_completed=session.is_completed,
        readiness_score=session.readiness_score,
        total_tonnage=float(session.total_tonnage or 0.0),
        hard_sets_count=session.hard_sets_count or 0,
        notes=session.notes,
        sets=set_responses,
    )


async def list_sessions(
    db: AsyncSession,
    user_id: str,
    skip: int = 0,
    limit: int = 20,
) -> SessionListResponse:
    """Получить историю тренировок пользователя."""
    count_stmt = select(func.count(WorkoutSession.id)).where(WorkoutSession.user_id == user_id)
    total = (await db.execute(count_stmt)).scalar() or 0

    stmt = (
        select(WorkoutSession)
        .where(WorkoutSession.user_id == user_id)
        .order_by(WorkoutSession.start_time.desc())
        .offset(skip)
        .limit(limit)
    )
    result = await db.execute(stmt)
    sessions = result.scalars().all()

    items: list[SessionResponse] = []
    for s in sessions:
        items.append(await get_session(db, s.id, user_id))

    return SessionListResponse(items=items, total=total)


async def complete_set(
    db: AsyncSession,
    session_id: str,
    set_id: str,
    user_id: str,
    data: CompleteSetSchema,
) -> CompleteSetResponse:
    """
    Завершить подход — выполнить конвейер авторегуляции:
    1. Проверка сессии и пользователя
    2. Расчёт RIR и ансамбля e1RM
    3. Расчёт ΔRPE и W_next с шагом дисков и safety guards
    4. Обновление БД (включая подстановку W_next в следующий подход того же упражнения)
    5. Проверка Deload триггеров
    6. Обновление суммарного тоннажа и счётчика hard sets
    7. Формирование ответа с рекомендациями
    """
    # 1. Проверить сессию
    sess_stmt = select(WorkoutSession).where(
        WorkoutSession.id == session_id,
        WorkoutSession.user_id == user_id,
    )
    session = (await db.execute(sess_stmt)).scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Сессия не найдена")
    if session.is_completed:
        raise HTTPException(status_code=400, detail="Сессия уже завершена")

    # 2. Получить пользователя для k и weight_step
    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    sensitivity_k = float(user.sensitivity_k) if user else 0.030
    weight_step = float(user.weight_step) if user else 2.50

    # 3. Найти подход
    set_stmt = select(SessionSet).where(
        SessionSet.id == set_id,
        SessionSet.session_id == session_id,
    )
    session_set = (await db.execute(set_stmt)).scalar_one_or_none()
    if not session_set:
        raise HTTPException(status_code=404, detail="Подход не найден")

    # 4. Math Engine:
    rir = round(10.0 - data.fact_rpe, 1)
    delta_rpe = round(data.fact_rpe - float(session_set.plan_rpe), 1)

    # e1RM расчет
    computed_e1rm: float | None = None
    try:
        computed_e1rm = calc_e1rm(data.fact_weight, data.fact_reps, data.fact_rpe)
    except (E1RMUnreliableError, ValueError):
        computed_e1rm = None

    # Авторегуляция веса
    autoreg = autoregulate_weight(
        weight_fact=data.fact_weight,
        rpe_fact=data.fact_rpe,
        rpe_plan=float(session_set.plan_rpe),
        k=sensitivity_k,
        step=weight_step,
    )
    recommended_next_weight = autoreg.weight_next

    # Hard set классификация
    is_hard = is_hard_set(data.set_type, data.fact_rpe)

    # 5. Обновить текущий подход
    session_set.fact_weight = data.fact_weight
    session_set.fact_reps = data.fact_reps
    session_set.fact_rpe = data.fact_rpe
    session_set.fact_rir = rir
    session_set.delta_rpe = delta_rpe
    session_set.computed_e1rm = computed_e1rm
    session_set.recommended_next_weight = recommended_next_weight
    session_set.set_type = data.set_type
    session_set.is_completed = True
    session_set.completed_at = datetime.now(timezone.utc)

    # 6. Автоматическая подстановка веса в следующий подход того же упражнения в этой сессии
    next_set_stmt = (
        select(SessionSet)
        .where(
            SessionSet.session_id == session_id,
            SessionSet.exercise_id == session_set.exercise_id,
            SessionSet.set_order > session_set.set_order,
            SessionSet.is_completed.is_(False),
        )
        .order_by(SessionSet.set_order)
    )
    next_set = (await db.execute(next_set_stmt)).scalars().first()
    if next_set:
        next_set.plan_weight = recommended_next_weight

    # 7. Проверка условий делода по истории пользователя
    history_sets_stmt = (
        select(SessionSet.delta_rpe)
        .join(WorkoutSession, SessionSet.session_id == WorkoutSession.id)
        .where(
            WorkoutSession.user_id == user_id,
            SessionSet.is_completed.is_(True),
            SessionSet.set_type == SetType.work.value,
            SessionSet.delta_rpe.is_not(None),
        )
        .order_by(SessionSet.completed_at.desc())
        .limit(10)
    )
    delta_rpes_hist = [float(r[0]) for r in (await db.execute(history_sets_stmt)).all() if r[0] is not None]
    delta_rpes_hist.reverse()

    # Проверка deload
    deload_rec = detect_deload(delta_rpes_hist)
    deload_warning = deload_rec.needs_deload

    # 8. Пересчет суммарного тоннажа и Hard Sets сессии
    all_sets_stmt = select(SessionSet).where(SessionSet.session_id == session_id)
    all_sets = (await db.execute(all_sets_stmt)).scalars().all()

    total_tonnage = 0.0
    hard_sets_count = 0
    for s in all_sets:
        if s.is_completed and s.fact_weight and s.fact_reps:
            total_tonnage += float(s.fact_weight) * s.fact_reps
            if is_hard_set(s.set_type, float(s.fact_rpe) if s.fact_rpe else None):
                hard_sets_count += 1

    session.total_tonnage = round(total_tonnage, 2)
    session.hard_sets_count = hard_sets_count

    await db.commit()

    # 9. Текст обратной связи
    weight_diff = recommended_next_weight - data.fact_weight
    if delta_rpe > 0:
        if weight_diff < 0:
            feedback_message = f"Нагрузка превысила план (ΔRPE +{delta_rpe:.1f}). Вес следующего сета снижен на {abs(weight_diff):.1f} кг."
        else:
            feedback_message = f"Нагрузка превысила план (ΔRPE +{delta_rpe:.1f}). Вес сохранён на уровне {recommended_next_weight:.1f} кг."
    elif delta_rpe < 0:
        if weight_diff > 0:
            feedback_message = f"Подход выполнен с запасом (ΔRPE {delta_rpe:.1f}). Вес увеличен на +{weight_diff:.1f} кг."
        else:
            feedback_message = f"Подход выполнен с запасом (ΔRPE {delta_rpe:.1f}). Текущий рабочий вес зафиксирован."
    else:
        feedback_message = "Подход выполнен строго по плану. Рабочий вес подтверждён."

    if autoreg.recommend_extra_rest:
        feedback_message += " Внимание: высокий уровень утомления! Рекомендуется увеличенный отдых 5 минут."

    return CompleteSetResponse(
        success=True,
        data=CompleteSetResultData(
            set_id=session_set.id,
            delta_rpe=delta_rpe,
            computed_e1rm=computed_e1rm,
            recommended_next_weight=recommended_next_weight,
            rest_timer_seconds=autoreg.rest_seconds,
            is_hard_set=is_hard,
            deload_warning=deload_warning,
            feedback_message=feedback_message,
        ),
    )


async def finish_session(
    db: AsyncSession,
    session_id: str,
    user_id: str,
    readiness_score: int | None = None,
    notes: str | None = None,
) -> SessionResponse:
    """Завершить тренировочную сессию."""
    stmt = select(WorkoutSession).where(
        WorkoutSession.id == session_id,
        WorkoutSession.user_id == user_id,
    )
    result = await db.execute(stmt)
    session = result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Тренировочная сессия не найдена",
        )

    # Idempotent: если уже завершена — просто вернуть без ошибки
    if session.is_completed:
        return await get_session(db, session.id, user_id)

    session.is_completed = True
    session.end_time = datetime.now(timezone.utc)
    if readiness_score is not None:
        session.readiness_score = readiness_score
    if notes is not None:
        session.notes = notes

    await db.commit()
    return await get_session(db, session.id, user_id)


async def add_exercise_to_session(
    db: AsyncSession,
    session_id: str,
    user_id: str,
    data: AddExerciseToSessionRequest,
) -> SessionResponse:
    """Добавить упражнение и его плановые подходы в активную сессию."""
    stmt = (
        select(WorkoutSession)
        .options(selectinload(WorkoutSession.sets))
        .where(
            WorkoutSession.id == session_id,
            WorkoutSession.user_id == user_id,
        )
    )
    session = (await db.execute(stmt)).scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Тренировочная сессия не найдена")
    if session.is_completed:
        raise HTTPException(status_code=400, detail="Сессия уже завершена")

    ex_stmt = select(Exercise).where(Exercise.id == data.exercise_id)
    exercise = (await db.execute(ex_stmt)).scalar_one_or_none()
    if not exercise:
        raise HTTPException(status_code=404, detail="Упражнение не найдено")

    # Определяем вес по умолчанию, если не передан
    plan_weight = data.plan_weight
    if plan_weight is None:
        # Ищем последний выполненный подход пользователя по этому упражнению
        last_set_stmt = (
            select(SessionSet)
            .join(WorkoutSession, SessionSet.session_id == WorkoutSession.id)
            .where(
                WorkoutSession.user_id == user_id,
                SessionSet.exercise_id == exercise.id,
                SessionSet.is_completed.is_(True),
            )
            .order_by(SessionSet.completed_at.desc())
            .limit(1)
        )
        last_set = (await db.execute(last_set_stmt)).scalars().first()
        if last_set and last_set.fact_weight:
            plan_weight = float(last_set.fact_weight)
        elif exercise.is_compound:
            plan_weight = 50.0
        else:
            plan_weight = 20.0

    plan_reps = data.plan_reps
    if plan_reps == 10 and exercise.is_compound:
        plan_reps = 5

    max_order = max([s.set_order for s in session.sets], default=0)

    for i in range(data.target_sets):
        max_order += 1
        new_set = SessionSet(
            id=str(uuid4()),
            session_id=session.id,
            exercise_id=exercise.id,
            set_order=max_order,
            set_type=SetType.work.value,
            plan_weight=plan_weight,
            plan_reps=plan_reps,
            plan_rpe=float(data.plan_rpe),
            is_completed=False,
        )
        db.add(new_set)
        session.sets.append(new_set)

    await db.commit()
    return await get_session(db, session.id, user_id)


async def add_set_to_exercise(
    db: AsyncSession,
    session_id: str,
    exercise_id: str,
    user_id: str,
    data: AddSetToExerciseRequest,
) -> SessionResponse:
    """Добавить один подход к конкретному упражнению в сессии."""
    stmt = (
        select(WorkoutSession)
        .options(selectinload(WorkoutSession.sets))
        .where(
            WorkoutSession.id == session_id,
            WorkoutSession.user_id == user_id,
        )
    )
    session = (await db.execute(stmt)).scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Тренировочная сессия не найдена")
    if session.is_completed:
        raise HTTPException(status_code=400, detail="Сессия уже завершена")

    ex_sets = [s for s in session.sets if s.exercise_id == exercise_id]

    if ex_sets:
        last_ex_set = max(ex_sets, key=lambda s: s.set_order)
        default_weight = (
            float(last_ex_set.recommended_next_weight)
            if last_ex_set.recommended_next_weight is not None
            else float(last_ex_set.fact_weight or last_ex_set.plan_weight)
        )
        default_reps = last_ex_set.fact_reps or last_ex_set.plan_reps
        default_rpe = float(last_ex_set.plan_rpe)

        insert_after_order = last_ex_set.set_order

        # Сдвигаем все последующие подходы в сессии на +1
        for s in session.sets:
            if s.set_order > insert_after_order:
                s.set_order += 1

        new_order = insert_after_order + 1
    else:
        # Упражнения еще нет в сессии
        ex_stmt = select(Exercise).where(Exercise.id == exercise_id)
        exercise = (await db.execute(ex_stmt)).scalar_one_or_none()
        if not exercise:
            raise HTTPException(status_code=404, detail="Упражнение не найдено")

        default_weight = 50.0 if exercise.is_compound else 20.0
        default_reps = 5 if exercise.is_compound else 10
        default_rpe = 8.0
        new_order = max([s.set_order for s in session.sets], default=0) + 1

    plan_weight = data.plan_weight if data.plan_weight is not None else default_weight
    plan_reps = data.plan_reps if data.plan_reps is not None else default_reps
    plan_rpe = data.plan_rpe if data.plan_rpe is not None else default_rpe

    new_set = SessionSet(
        id=str(uuid4()),
        session_id=session.id,
        exercise_id=exercise_id,
        set_order=new_order,
        set_type=SetType.work.value,
        plan_weight=plan_weight,
        plan_reps=plan_reps,
        plan_rpe=plan_rpe,
        is_completed=False,
    )
    db.add(new_set)
    session.sets.append(new_set)
    await db.commit()
    return await get_session(db, session.id, user_id)


async def swap_exercise_in_session(
    db: AsyncSession,
    session_id: str,
    old_exercise_id: str,
    new_exercise_id: str,
    user_id: str,
) -> SessionResponse:
    """Заменить упражнение (незавершённые подходы) на другое упражнение."""
    stmt = (
        select(WorkoutSession)
        .options(selectinload(WorkoutSession.sets))
        .where(
            WorkoutSession.id == session_id,
            WorkoutSession.user_id == user_id,
        )
    )
    session = (await db.execute(stmt)).scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Тренировочная сессия не найдена")
    if session.is_completed:
        raise HTTPException(status_code=400, detail="Сессия уже завершена")

    new_ex = (await db.execute(select(Exercise).where(Exercise.id == new_exercise_id))).scalar_one_or_none()
    if not new_ex:
        raise HTTPException(status_code=404, detail="Новое упражнение не найдено")

    sets_to_swap = [s for s in session.sets if s.exercise_id == old_exercise_id and not s.is_completed]
    any_old_sets = [s for s in session.sets if s.exercise_id == old_exercise_id]
    if not any_old_sets:
        raise HTTPException(status_code=404, detail="Упражнение не найдено в этой сессии")

    # Ищем прошлый вес для нового упражнения
    last_set_stmt = (
        select(SessionSet)
        .join(WorkoutSession, SessionSet.session_id == WorkoutSession.id)
        .where(
            WorkoutSession.user_id == user_id,
            SessionSet.exercise_id == new_exercise_id,
            SessionSet.is_completed.is_(True),
        )
        .order_by(SessionSet.completed_at.desc())
        .limit(1)
    )
    last_set = (await db.execute(last_set_stmt)).scalars().first()
    new_weight = float(last_set.fact_weight) if last_set and last_set.fact_weight else (50.0 if new_ex.is_compound else 20.0)

    if sets_to_swap:
        for s in sets_to_swap:
            s.exercise_id = new_exercise_id
            s.plan_weight = new_weight
            if new_ex.is_compound and s.plan_reps > 8:
                s.plan_reps = 5
    else:
        # Все подходы старого упражнения уже выполнены — добавляем подходы для нового упражнения
        max_order = max([s.set_order for s in session.sets], default=0)
        reps = 5 if new_ex.is_compound else 10
        for _ in range(3):
            max_order += 1
            new_set = SessionSet(
                id=str(uuid4()),
                session_id=session.id,
                exercise_id=new_exercise_id,
                set_order=max_order,
                set_type=SetType.work.value,
                plan_weight=new_weight,
                plan_reps=reps,
                plan_rpe=8.0,
                is_completed=False,
            )
            db.add(new_set)
            session.sets.append(new_set)

    await db.commit()
    return await get_session(db, session.id, user_id)


async def delete_set_from_session(
    db: AsyncSession,
    session_id: str,
    set_id: str,
    user_id: str,
) -> SessionResponse:
    """Удалить подход из тренировочной сессии."""
    stmt = (
        select(WorkoutSession)
        .options(selectinload(WorkoutSession.sets))
        .where(
            WorkoutSession.id == session_id,
            WorkoutSession.user_id == user_id,
        )
    )
    session = (await db.execute(stmt)).scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Тренировочная сессия не найдена")
    if session.is_completed:
        raise HTTPException(status_code=400, detail="Сессия уже завершена")

    target_set = next((s for s in session.sets if s.id == set_id), None)
    if not target_set:
        # Идемпотентно: если подход уже удален, возвращаем актуальное состояние
        return await get_session(db, session.id, user_id)

    # Удаляем подход из коллекции сессии и из БД
    session.sets = [s for s in session.sets if s.id != set_id]
    await db.delete(target_set)
    await db.flush()

    # Пересчитываем нумерацию set_order для оставшихся подходов
    for index, s in enumerate(sorted(session.sets, key=lambda x: x.set_order), start=1):
        s.set_order = index

    # Пересчитываем тоннаж и hard sets
    total_tonnage = 0.0
    hard_sets_count = 0
    for s in session.sets:
        if s.is_completed and s.fact_weight and s.fact_reps:
            total_tonnage += float(s.fact_weight) * s.fact_reps
            if is_hard_set(s.set_type, float(s.fact_rpe) if s.fact_rpe else None):
                hard_sets_count += 1

    session.total_tonnage = round(total_tonnage, 2)
    session.hard_sets_count = hard_sets_count

    await db.commit()
    return await get_session(db, session.id, user_id)


async def delete_exercise_from_session(
    db: AsyncSession,
    session_id: str,
    exercise_id: str,
    user_id: str,
) -> SessionResponse:
    """Удалить упражнение со всеми его подходами из тренировочной сессии."""
    stmt = (
        select(WorkoutSession)
        .options(selectinload(WorkoutSession.sets))
        .where(
            WorkoutSession.id == session_id,
            WorkoutSession.user_id == user_id,
        )
    )
    session = (await db.execute(stmt)).scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Тренировочная сессия не найдена")
    if session.is_completed:
        raise HTTPException(status_code=400, detail="Сессия уже завершена")

    ex_sets = [s for s in session.sets if s.exercise_id == exercise_id]
    if not ex_sets:
        # Идемпотентно: если упражнения уже нет в сессии, возвращаем актуальное состояние
        return await get_session(db, session.id, user_id)

    # Удаляем все подходы упражнения из коллекции и из БД
    session.sets = [s for s in session.sets if s.exercise_id != exercise_id]
    for s in ex_sets:
        await db.delete(s)
    await db.flush()

    # Пересчитываем нумерацию set_order для оставшихся подходов
    for index, s in enumerate(sorted(session.sets, key=lambda x: x.set_order), start=1):
        s.set_order = index

    # Пересчитываем суммарный тоннаж и hard sets
    total_tonnage = 0.0
    hard_sets_count = 0
    for s in session.sets:
        if s.is_completed and s.fact_weight and s.fact_reps:
            total_tonnage += float(s.fact_weight) * s.fact_reps
            if is_hard_set(s.set_type, float(s.fact_rpe) if s.fact_rpe else None):
                hard_sets_count += 1

    session.total_tonnage = round(total_tonnage, 2)
    session.hard_sets_count = hard_sets_count

    await db.commit()
    return await get_session(db, session.id, user_id)


async def delete_session(
    db: AsyncSession,
    session_id: str,
    user_id: str,
) -> None:
    """
    Полностью удалить тренировочную сессию из БД без следов (каскадно удаляет подходы).
    """
    stmt = (
        select(WorkoutSession)
        .options(selectinload(WorkoutSession.sets))
        .where(
            WorkoutSession.id == session_id,
            WorkoutSession.user_id == user_id,
        )
    )
    session = (await db.execute(stmt)).scalar_one_or_none()
    if not session:
        # Идемпотентно: если уже удалена, ничего не делаем
        return

    await db.delete(session)
    await db.commit()


async def update_session(
    db: AsyncSession,
    session_id: str,
    user_id: str,
    data: SessionUpdateRequest,
) -> SessionResponse:
    """
    Редактировать параметры тренировочной сессии (дату, заметки, readiness_score).
    """
    stmt = (
        select(WorkoutSession)
        .options(selectinload(WorkoutSession.sets))
        .where(
            WorkoutSession.id == session_id,
            WorkoutSession.user_id == user_id,
        )
    )
    session = (await db.execute(stmt)).scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Тренировочная сессия не найдена")

    if data.start_time is not None:
        session.start_time = data.start_time
    if data.notes is not None:
        session.notes = data.notes
    if data.readiness_score is not None:
        session.readiness_score = data.readiness_score

    await db.commit()
    return await get_session(db, session_id, user_id)


async def repeat_session(
    db: AsyncSession,
    session_id: str,
    user_id: str,
) -> SessionResponse:
    """
    Создать новую активную тренировочную сессию на основе указанной (повтор тренировки).
    Копирует все упражнения и подходы (с их целевыми/фактическими весами) в новую незавершённую сессию.
    """
    stmt = (
        select(WorkoutSession)
        .options(selectinload(WorkoutSession.sets))
        .where(
            WorkoutSession.id == session_id,
            WorkoutSession.user_id == user_id,
        )
    )
    source_session = (await db.execute(stmt)).scalar_one_or_none()
    if not source_session:
        raise HTTPException(status_code=404, detail="Тренировочная сессия не найдена")

    # Создаём новую сессию
    new_session = WorkoutSession(
        id=str(uuid4()),
        user_id=user_id,
        workout_id=source_session.workout_id,
        start_time=datetime.now(timezone.utc),
        is_completed=False,
        total_tonnage=0.0,
        hard_sets_count=0,
    )
    db.add(new_session)
    await db.flush()

    # Клонируем все подходы как невыполненные
    sorted_sets = sorted(source_session.sets, key=lambda s: s.set_order)
    for s in sorted_sets:
        # В качестве планового веса берём факт из прошлой тренировки (если был), иначе исходный план
        plan_w = float(s.fact_weight) if (s.fact_weight is not None and s.fact_weight > 0) else float(s.plan_weight)
        plan_r = s.fact_reps if (s.fact_reps is not None and s.fact_reps > 0) else s.plan_reps
        plan_rpe = float(s.fact_rpe) if (s.fact_rpe is not None and s.fact_rpe > 0) else float(s.plan_rpe)

        new_set = SessionSet(
            id=str(uuid4()),
            session_id=new_session.id,
            exercise_id=s.exercise_id,
            set_order=s.set_order,
            set_type=s.set_type,
            plan_weight=plan_w,
            plan_reps=plan_r,
            plan_rpe=plan_rpe,
            is_completed=False,
        )
        db.add(new_set)

    await db.commit()
    return await get_session(db, new_session.id, user_id)


async def reopen_session(
    db: AsyncSession,
    session_id: str,
    user_id: str,
) -> SessionResponse:
    """
    Открыть заново завершённую тренировочную сессию для редактирования.
    Переводит сессию в статус is_completed = False, чтобы пользователь мог
    редактировать подходы, веса, добавлять/заменять/удалять упражнения на активном экране тренировки.
    """
    stmt = (
        select(WorkoutSession)
        .options(selectinload(WorkoutSession.sets))
        .where(
            WorkoutSession.id == session_id,
            WorkoutSession.user_id == user_id,
        )
    )
    session = (await db.execute(stmt)).scalar_one_or_none()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Тренировочная сессия не найдена",
        )

    session.is_completed = False
    await db.commit()
    return await get_session(db, session_id, user_id)




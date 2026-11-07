"""
Seed-данные — ~20 базовых упражнений для каталога.

Заполняет таблицу exercises при первом запуске приложения.
"""

from sqlalchemy import select, func

from app.core.database import async_session_factory
from app.models.exercise import Exercise, ExerciseCategory, TargetMuscleGroup

# Каталог базовых упражнений (название на русском)
BASE_EXERCISES = [
    # ─── Приседания (squat) ───
    {
        "name": "Приседания со штангой на спине",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.quads,
        "is_compound": True,
        "description": "Базовое многосуставное упражнение для нижней части тела",
    },
    {
        "name": "Фронтальные приседания",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.quads,
        "is_compound": True,
        "description": "Приседания со штангой на груди, акцент на квадрицепсы",
    },
    {
        "name": "Приседания в ножницы (выпады)",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.quads,
        "is_compound": True,
        "description": "Унилатеральное упражнение для ног",
    },
    {
        "name": "Гакк-приседания",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.quads,
        "is_compound": True,
        "description": "Приседания в гакк-машине",
    },
    # ─── Жим лёжа (bench) ───
    {
        "name": "Жим штанги лёжа",
        "category": ExerciseCategory.bench,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Классический жим лёжа на горизонтальной скамье",
    },
    {
        "name": "Жим штанги на наклонной скамье",
        "category": ExerciseCategory.bench,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Жим на наклонной скамье для верха грудных",
    },
    {
        "name": "Жим гантелей лёжа",
        "category": ExerciseCategory.bench,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Жим гантелей на горизонтальной скамье",
    },
    # ─── Становая тяга (deadlift) ───
    {
        "name": "Становая тяга классическая",
        "category": ExerciseCategory.deadlift,
        "primary_muscle": TargetMuscleGroup.back,
        "is_compound": True,
        "description": "Классическая становая тяга со штангой",
    },
    {
        "name": "Становая тяга сумо",
        "category": ExerciseCategory.deadlift,
        "primary_muscle": TargetMuscleGroup.glutes,
        "is_compound": True,
        "description": "Становая тяга широкой постановкой ног",
    },
    {
        "name": "Румынская тяга",
        "category": ExerciseCategory.deadlift,
        "primary_muscle": TargetMuscleGroup.hamstrings,
        "is_compound": True,
        "description": "Тяга на прямых ногах для задней поверхности бедра",
    },
    # ─── Жим над головой (overhead_press) ───
    {
        "name": "Жим штанги стоя (армейский жим)",
        "category": ExerciseCategory.overhead_press,
        "primary_muscle": TargetMuscleGroup.shoulders,
        "is_compound": True,
        "description": "Жим штанги над головой стоя",
    },
    {
        "name": "Жим гантелей сидя",
        "category": ExerciseCategory.overhead_press,
        "primary_muscle": TargetMuscleGroup.shoulders,
        "is_compound": True,
        "description": "Жим гантелей над головой сидя на скамье",
    },
    # ─── Аксессуары (accessory) ───
    {
        "name": "Подтягивания",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.back,
        "is_compound": True,
        "description": "Подтягивания на турнике широким хватом",
    },
    {
        "name": "Тяга штанги в наклоне",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.back,
        "is_compound": True,
        "description": "Тяга штанги к поясу в наклоне",
    },
    {
        "name": "Сгибания рук со штангой",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.arms,
        "is_compound": False,
        "description": "Изолированное упражнение для бицепса",
    },
    {
        "name": "Разгибания рук на блоке (трицепс)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.arms,
        "is_compound": False,
        "description": "Изолированное упражнение для трицепса",
    },
    {
        "name": "Разведение гантелей в стороны",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.shoulders,
        "is_compound": False,
        "description": "Изолированное упражнение для средних дельт",
    },
    {
        "name": "Жим ногами в тренажёре",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.quads,
        "is_compound": True,
        "description": "Жим платформы ногами в тренажёре",
    },
    {
        "name": "Ягодичный мостик со штангой",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.glutes,
        "is_compound": False,
        "description": "Изолированное упражнение для ягодичных мышц",
    },
    {
        "name": "Планка",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.core,
        "is_compound": False,
        "description": "Статическое упражнение для кора",
    },
    {
        "name": "Сгибания ног в тренажёре",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.hamstrings,
        "is_compound": False,
        "description": "Изолированное упражнение для бицепса бедра",
    },
]


async def seed_exercises() -> None:
    """
    Заполнить таблицу exercises базовыми упражнениями.

    Пропускает, если данные уже существуют.
    """
    async with async_session_factory() as session:
        # Проверить, есть ли уже системные упражнения
        stmt = select(func.count(Exercise.id)).where(Exercise.is_custom == False)
        result = await session.execute(stmt)
        count = result.scalar() or 0

        if count > 0:
            return  # Данные уже загружены

        for ex_data in BASE_EXERCISES:
            exercise = Exercise(
                name=ex_data["name"],
                category=ex_data["category"],
                primary_muscle=ex_data["primary_muscle"],
                is_compound=ex_data["is_compound"],
                description=ex_data.get("description"),
                is_custom=False,
                created_by_user_id=None,
            )
            session.add(exercise)

        await session.commit()

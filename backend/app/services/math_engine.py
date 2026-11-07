"""
Математический движок — расчёт e1RM, авторегуляция ΔRPE, deload-детекция.

Все формулы реализованы по спецификации дипломного проекта.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


# ═══════════════════════════════════════════════════════════════════════
# Исключения
# ═══════════════════════════════════════════════════════════════════════

class E1RMUnreliableError(ValueError):
    """Слишком большое R_eff (> 15) — формулы становятся ненадёжными."""
    pass


# ═══════════════════════════════════════════════════════════════════════
# e1RM — Расчёт оценочного одноповторного максимума
# ═══════════════════════════════════════════════════════════════════════

def _epley(w: float, r: float) -> float:
    """Формула Epley: W * (1 + R_eff / 30)."""
    return w * (1.0 + r / 30.0)


def _brzycki(w: float, r: float) -> float:
    """Формула Brzycki: W / (1.0278 − 0.0278 * R_eff)."""
    denom = 1.0278 - 0.0278 * r
    if denom <= 0:
        return _epley(w, r)  # fallback для предотвращения деления на 0
    return w / denom


def _wathan(w: float, r: float) -> float:
    """Формула Wathan: 100 * W / (48.8 + 53.8 * exp(−0.075 * R_eff))."""
    return 100.0 * w / (48.8 + 53.8 * math.exp(-0.075 * r))


def _lombardi(w: float, r: float) -> float:
    """Формула Lombardi: W * R_eff ^ 0.10."""
    return w * (r ** 0.10)


def calc_e1rm(weight: float, reps: int, rpe: float) -> float:
    """
    Рассчитать оценочный одноповторный максимум (e1RM).

    Используется ансамблевое среднее четырёх формул:
    Epley, Brzycki, Wathan, Lombardi.

    Args:
        weight: поднятый вес (кг).
        reps: фактическое количество повторений (R_fact).
        rpe: фактический RPE (1.0–10.0).

    Returns:
        Оценочный 1RM (кг), округлённый до 1 знака.

    Raises:
        E1RMUnreliableError: если R_eff > 15 (ненадёжный диапазон).
        ValueError: если вес или повторения некорректны.
    """
    if weight <= 0:
        raise ValueError("Вес должен быть > 0")
    if reps < 1:
        raise ValueError("Количество повторений должно быть >= 1")
    if not (1.0 <= rpe <= 10.0):
        raise ValueError("RPE должен быть в диапазоне 1.0–10.0")

    # RIR = 10 − RPE_fact
    rir = 10.0 - rpe
    # R_eff = R_fact + RIR
    r_eff = reps + rir

    if r_eff > 15.0:
        raise E1RMUnreliableError(
            f"R_eff = {r_eff:.1f} > 15: формулы ненадёжны в этом диапазоне"
        )

    if r_eff == 1.0:
        # Одно повторение на максимум → e1RM = вес
        return round(weight, 1)

    if r_eff < 1.0:
        # Теоретически невозможно, но обработаем
        return round(weight, 1)

    # Ансамблевое среднее четырёх формул
    estimates = [
        _epley(weight, r_eff),
        _brzycki(weight, r_eff),
        _wathan(weight, r_eff),
        _lombardi(weight, r_eff),
    ]
    e1rm = sum(estimates) / len(estimates)
    return round(e1rm, 1)


# ═══════════════════════════════════════════════════════════════════════
# Авторегуляция — коррекция веса по ΔRPE
# ═══════════════════════════════════════════════════════════════════════

@dataclass
class AutoregulationResult:
    """Результат авторегуляции нагрузки."""
    weight_next: float          # рекомендуемый вес на следующий подход
    delta_rpe: float            # ΔRPE = RPE_fact − RPE_plan
    adjustment_pct: float       # процент корректировки
    recommend_extra_rest: bool  # рекомендовать увеличенный отдых (300 с)
    rest_seconds: int           # рекомендуемое время отдыха
    force_reduction: bool       # принудительное снижение >= 7.5%


def autoregulate_weight(
    weight_fact: float,
    rpe_fact: float,
    rpe_plan: float,
    k: float = 0.030,
    step: float = 2.5,
) -> AutoregulationResult:
    """
    Рассчитать корректировку веса на основании ΔRPE.

    Args:
        weight_fact: фактически использованный вес (кг).
        rpe_fact: фактический RPE.
        rpe_plan: плановый RPE.
        k: коэффициент чувствительности (по умолчанию 0.030).
        step: шаг округления веса (по умолчанию 2.5 кг).

    Returns:
        AutoregulationResult с рекомендуемым весом и метаданными.
    """
    delta_rpe = rpe_fact - rpe_plan

    # W_raw = W_fact * (1 − delta_rpe * k)
    w_raw = weight_fact * (1.0 - delta_rpe * k)

    # Округление до ближайшего шага
    w_next = round(w_raw / step) * step

    # Безопасность: максимум +5% увеличения за один шаг
    max_weight = weight_fact * 1.05
    if w_next > max_weight:
        w_next = round(max_weight / step) * step

    recommend_extra_rest = False
    rest_seconds = 180
    force_reduction = False

    # Если ΔRPE >= 2.0 — критическая перегрузка
    if delta_rpe >= 2.0:
        recommend_extra_rest = True
        rest_seconds = 300
        force_reduction = True
        # Снижение минимум на 7.5%
        max_reduced = weight_fact * 0.925
        if w_next > max_reduced:
            w_next = round(max_reduced / step) * step

    adjustment_pct = ((w_next - weight_fact) / weight_fact) * 100.0 if weight_fact > 0 else 0.0

    return AutoregulationResult(
        weight_next=round(w_next, 1),
        delta_rpe=round(delta_rpe, 2),
        adjustment_pct=round(adjustment_pct, 2),
        recommend_extra_rest=recommend_extra_rest,
        rest_seconds=rest_seconds,
        force_reduction=force_reduction,
    )


# ═══════════════════════════════════════════════════════════════════════
# Deload-детекция — обнаружение необходимости разгрузки
# ═══════════════════════════════════════════════════════════════════════

@dataclass
class DeloadRecommendation:
    """Рекомендация по деload-неделе."""
    needs_deload: bool
    triggers: list[str]
    avg_delta_rpe: float | None
    e1rm_drop_pct: float | None
    hard_set_reduction_pct: float  # рекомендуемое снижение тяжёлых подходов (%)
    weight_reduction_pct: float    # рекомендуемое снижение веса (%)


def detect_deload(
    delta_rpe_values: list[float],
    e1rm_history: list[float] | None = None,
    rpe_history: list[float] | None = None,
) -> DeloadRecommendation:
    """
    Определить необходимость deload (разгрузочной недели).

    Триггеры:
      1. Среднее ΔRPE >= 0.75 за последние 6 подряд рабочих подходов.
      2. Падение e1RM >= 4.5% при RPE >= 9.0 в 2 последовательных сессиях.

    Args:
        delta_rpe_values: список ΔRPE за последние рабочие подходы (в хронологическом порядке).
        e1rm_history: список e1RM за последние сессии (мин. 2 значения).
        rpe_history: список RPE за последние сессии (параллельно e1rm_history).

    Returns:
        DeloadRecommendation с рекомендацией.
    """
    triggers: list[str] = []
    avg_delta: float | None = None
    e1rm_drop: float | None = None

    # ─── Триггер 1: среднее ΔRPE >= 0.75 за 6 последовательных рабочих подходов ───
    if len(delta_rpe_values) >= 6:
        last_six = delta_rpe_values[-6:]
        avg_delta = sum(last_six) / len(last_six)
        if avg_delta >= 0.75:
            triggers.append(
                f"Среднее ΔRPE = {avg_delta:.2f} >= 0.75 за последние 6 рабочих подходов"
            )

    # ─── Триггер 2: падение e1RM >= 4.5% при RPE >= 9.0 в 2 сессиях ───
    if (
        e1rm_history is not None
        and rpe_history is not None
        and len(e1rm_history) >= 2
        and len(rpe_history) >= 2
    ):
        last_two_e1rm = e1rm_history[-2:]
        last_two_rpe = rpe_history[-2:]

        if last_two_e1rm[0] > 0:
            drop_pct = ((last_two_e1rm[0] - last_two_e1rm[1]) / last_two_e1rm[0]) * 100.0
            e1rm_drop = drop_pct
            if (
                drop_pct >= 4.5
                and last_two_rpe[0] >= 9.0
                and last_two_rpe[1] >= 9.0
            ):
                triggers.append(
                    f"Падение e1RM на {drop_pct:.1f}% при RPE >= 9.0 "
                    f"в 2 последовательных сессиях"
                )

    needs_deload = len(triggers) > 0

    return DeloadRecommendation(
        needs_deload=needs_deload,
        triggers=triggers,
        avg_delta_rpe=round(avg_delta, 2) if avg_delta is not None else None,
        e1rm_drop_pct=round(e1rm_drop, 2) if e1rm_drop is not None else None,
        hard_set_reduction_pct=40.0 if needs_deload else 0.0,
        weight_reduction_pct=10.0 if needs_deload else 0.0,
    )


# ═══════════════════════════════════════════════════════════════════════
# Классификация hard-подходов
# ═══════════════════════════════════════════════════════════════════════

def is_hard_set(set_type: str, rpe_fact: float | None) -> bool:
    """
    Определить, является ли подход «тяжёлым» (hard set).

    Критерии: set_type == 'work' AND RPE_fact >= 6.5 (или RIR <= 3.5).

    Args:
        set_type: тип подхода ('warmup', 'work', 'drop', 'failure').
        rpe_fact: фактический RPE.

    Returns:
        True если подход является hard set.
    """
    if set_type != "work":
        return False
    if rpe_fact is None:
        return False
    return rpe_fact >= 6.5


@dataclass
class HardSetSummary:
    """Итог по hard-подходам для мышечной группы."""
    muscle_group: str
    count: int
    norm_min: int = 10
    norm_max: int = 20
    warning: bool = False
    warning_message: str | None = None


def classify_hard_sets_weekly(
    sets_by_muscle: dict[str, int],
) -> list[HardSetSummary]:
    """
    Классифицировать hard-подходы по мышечным группам за неделю.

    Нормы: 10–20 hard sets / мышечная группа / неделя.
    Предупреждение при > 22 подходов.

    Args:
        sets_by_muscle: словарь {мышечная_группа: количество_hard_sets}.

    Returns:
        Список HardSetSummary по каждой мышечной группе.
    """
    results: list[HardSetSummary] = []

    for muscle, count in sets_by_muscle.items():
        warning = count > 22
        warning_msg = None
        if warning:
            warning_msg = (
                f"Превышен объём: {count} hard sets для {muscle} "
                f"(рекомендуемый максимум: 22)"
            )
        results.append(
            HardSetSummary(
                muscle_group=muscle,
                count=count,
                warning=warning,
                warning_message=warning_msg,
            )
        )

    return results

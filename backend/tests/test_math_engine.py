"""
Тесты математического движка: e1RM, ΔRPE авторегуляция, Deload детекция, Hard Sets.
"""

import pytest
from app.services.math_engine import (
    E1RMUnreliableError,
    autoregulate_weight,
    calc_e1rm,
    classify_hard_sets_weekly,
    detect_deload,
    is_hard_set,
)


class TestE1RM:
    """Тестирование расчёта оценочного одноповторного максимума (e1RM)."""

    def test_single_rep_maximum(self):
        """При R_eff = 1.0 e1RM равен фактическому весу."""
        # 1 повторение с RPE 10.0 -> RIR = 0, R_eff = 1
        result = calc_e1rm(weight=100.0, reps=1, rpe=10.0)
        assert result == 100.0

    def test_ensemble_calculation(self):
        """Проверка расчёта ансамбля (Epley, Brzycki, Wathan, Lombardi) для 5 повт. @ RPE 9.0."""
        # RIR = 10 - 9 = 1.0; R_eff = 5 + 1 = 6.0
        # Epley: 100 * (1 + 6/30) = 120.0
        # Brzycki: 100 / (1.0278 - 0.0278 * 6) = 116.14
        # Wathan: 100 * 100 / (48.8 + 53.8 * exp(-0.075 * 6)) = 119.86
        # Lombardi: 100 * (6 ^ 0.10) = 119.62
        # Среднее ~ 118.9
        result = calc_e1rm(weight=100.0, reps=5, rpe=9.0)
        assert 118.0 <= result <= 120.5

    def test_boundary_r_eff_15(self):
        """Граничное значение R_eff = 15 допустимо."""
        # 10 повт. @ RPE 5.0 -> RIR = 5.0, R_eff = 15.0
        result = calc_e1rm(weight=80.0, reps=10, rpe=5.0)
        assert result > 80.0

    def test_unreliable_when_r_eff_gt_15(self):
        """Если R_eff > 15, возбуждается исключение E1RMUnreliableError."""
        # 12 повт. @ RPE 6.0 -> RIR = 4.0, R_eff = 16.0 > 15
        with pytest.raises(E1RMUnreliableError):
            calc_e1rm(weight=70.0, reps=12, rpe=6.0)

    def test_invalid_inputs(self):
        """Проверка валидации входных параметров."""
        with pytest.raises(ValueError, match="Вес"):
            calc_e1rm(weight=0.0, reps=5, rpe=8.0)
        with pytest.raises(ValueError, match="повторений"):
            calc_e1rm(weight=100.0, reps=0, rpe=8.0)
        with pytest.raises(ValueError, match="RPE"):
            calc_e1rm(weight=100.0, reps=5, rpe=11.0)


class TestAutoregulation:
    """Тестирование авторегуляции веса по ΔRPE."""

    def test_on_target_no_change(self):
        """Если фактический RPE совпадает с планом, вес не меняется."""
        result = autoregulate_weight(weight_fact=100.0, rpe_fact=8.0, rpe_plan=8.0)
        assert result.delta_rpe == 0.0
        assert result.weight_next == 100.0
        assert not result.recommend_extra_rest

    def test_overload_weight_reduced(self):
        """Если RPE выше плана, вес снижается с шагом 2.5 кг."""
        # 100 кг при плане RPE 8.0 выполнен на RPE 9.0 (ΔRPE = +1.0)
        # W_raw = 100 * (1 - 1.0 * 0.03) = 97.0 -> округление до 97.5 кг
        result = autoregulate_weight(weight_fact=100.0, rpe_fact=9.0, rpe_plan=8.0, k=0.030, step=2.5)
        assert result.delta_rpe == 1.0
        assert result.weight_next == 97.5

    def test_reserve_weight_increased(self):
        """Если RPE ниже плана (запас), вес увеличивается."""
        # 100 кг при плане 8.0 выполнен на RPE 7.0 (ΔRPE = -1.0)
        # W_raw = 100 * (1 - (-1.0) * 0.03) = 103.0 -> 102.5 кг
        result = autoregulate_weight(weight_fact=100.0, rpe_fact=7.0, rpe_plan=8.0, k=0.030, step=2.5)
        assert result.delta_rpe == -1.0
        assert result.weight_next == 102.5

    def test_safety_guard_max_5_percent(self):
        """Прирост веса за один подход ограничен +5%."""
        # Большой запас: факт 6.0 при плане 8.5 (ΔRPE = -2.5)
        # W_raw = 100 * (1 + 2.5 * 0.03) = 107.5 кг (+7.5%)
        # Ограничение +5%: max 105.0 кг
        result = autoregulate_weight(weight_fact=100.0, rpe_fact=6.0, rpe_plan=8.5, k=0.030, step=2.5)
        assert result.weight_next <= 105.0

    def test_critical_overload_guard(self):
        """Критический перегруз ΔRPE >= 2.0: отдых 300 с и снижение >= 7.5%."""
        # Факт 10.0 при плане 8.0 (ΔRPE = +2.0)
        result = autoregulate_weight(weight_fact=100.0, rpe_fact=10.0, rpe_plan=8.0)
        assert result.delta_rpe >= 2.0
        assert result.recommend_extra_rest is True
        assert result.rest_seconds == 300
        assert result.weight_next <= 92.5  # минимум -7.5%


class TestDeloadDetection:
    """Тестирование триггеров переутомления (Deload)."""

    def test_trigger_1_consecutive_high_delta_rpe(self):
        """Триггер 1: среднее ΔRPE >= 0.75 на протяжении 6 подходов подряд."""
        deltas = [0.8, 1.0, 0.7, 0.9, 0.8, 0.8]  # среднее > 0.75
        result = detect_deload(delta_rpe_values=deltas)
        assert result.needs_deload is True
        assert result.hard_set_reduction_pct == 40.0
        assert result.weight_reduction_pct == 10.0
        assert len(result.triggers) > 0

    def test_trigger_2_e1rm_drop_at_high_rpe(self):
        """Триггер 2: падение e1RM >= 4.5% при RPE >= 9.0 в двух тренировках."""
        e1rms = [120.0, 114.0]  # падение 5.0% >= 4.5%
        rpes = [9.5, 9.0]
        result = detect_deload(delta_rpe_values=[0.0], e1rm_history=e1rms, rpe_history=rpes)
        assert result.needs_deload is True
        assert result.e1rm_drop_pct is not None
        assert result.e1rm_drop_pct >= 4.5

    def test_no_deload_when_normal(self):
        """Нормальное восстановление: делод не требуется."""
        deltas = [0.0, 0.2, -0.2, 0.1, 0.0, 0.2]
        result = detect_deload(delta_rpe_values=deltas)
        assert result.needs_deload is False


class TestHardSets:
    """Тестирование классификации рабочих подходов и недельного норматива."""

    def test_is_hard_set_criteria(self):
        assert is_hard_set("work", 7.0) is True
        assert is_hard_set("work", 6.5) is True
        assert is_hard_set("work", 6.0) is False
        assert is_hard_set("warmup", 8.0) is False

    def test_weekly_norm_warning(self):
        """Предупреждение при превышении 22 сетов в неделю."""
        data = {
            "chest": 14,   # оптимально (10-20)
            "quads": 24,   # превышение (>22)
        }
        summaries = classify_hard_sets_weekly(data)
        chest = next(s for s in summaries if s.muscle_group == "chest")
        quads = next(s for s in summaries if s.muscle_group == "quads")

        assert chest.warning is False
        assert quads.warning is True
        assert "Превышен объём" in quads.warning_message


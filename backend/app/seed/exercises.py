"""
Seed-данные — расширенный каталог базовых и изолированных упражнений с детальной классификацией по мышечным группам.

Заполняет таблицу exercises при запуске приложения, дополняет недостающие упражнения
и актуализирует primary_muscle для точной фильтрации.
"""

from sqlalchemy import select

from app.core.database import async_session_factory
from app.models.exercise import Exercise, ExerciseCategory, TargetMuscleGroup

# Каталог базовых упражнений (название на русском)
BASE_EXERCISES = [
    # ─── Квадрицепсы (quadriceps) ───
    {
        "name": "Приседания со штангой на спине",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.quadriceps,
        "is_compound": True,
        "description": "Базовое многосуставное упражнение со штангой для ног",
    },
    {
        "name": "Фронтальные приседания",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.quadriceps,
        "is_compound": True,
        "description": "Приседания со штангой на груди, акцент на квадрицепсы",
    },
    {
        "name": "Гакк-приседания",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.quadriceps,
        "is_compound": True,
        "description": "Приседания в гакк-машине с упором спиной",
    },
    {
        "name": "Приседания в тренажере Смита",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.quadriceps,
        "is_compound": True,
        "description": "Приседания в тренажере Смита по фиксированной траектории",
    },
    {
        "name": "Болгарские сплит-приседания с гантелями",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.quadriceps,
        "is_compound": True,
        "description": "Унилатеральные приседания с гантелями на одной ноге",
    },
    {
        "name": "Кубковые приседания (Goblet squat) с гантелью",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.quadriceps,
        "is_compound": True,
        "description": "Приседания с тяжелой гантелью перед грудью",
    },
    {
        "name": "Выпады с гантелями в движении",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.quadriceps,
        "is_compound": True,
        "description": "Шагающие выпады с гантелями в руках",
    },
    {
        "name": "Приседания в ножницы (выпады)",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.quadriceps,
        "is_compound": True,
        "description": "Унилатеральное упражнение для ног",
    },
    {
        "name": "Жим ногами в тренажёре",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.quadriceps,
        "is_compound": True,
        "description": "Жим платформы ногами в тренажёре под углом 45°",
    },
    {
        "name": "Разгибания ног в тренажере сидя",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.quadriceps,
        "is_compound": False,
        "description": "Изолированная проработка квадрицепсов в тренажёре",
    },

    # ─── Бицепс бедра (hamstrings) ───
    {
        "name": "Румынская тяга со штангой",
        "category": ExerciseCategory.deadlift,
        "primary_muscle": TargetMuscleGroup.hamstrings,
        "is_compound": True,
        "description": "Тяга на слегка согнутых ногах с отведением таза назад",
    },
    {
        "name": "Румынская тяга",
        "category": ExerciseCategory.deadlift,
        "primary_muscle": TargetMuscleGroup.hamstrings,
        "is_compound": True,
        "description": "Тяга на прямых ногах для задней поверхности бедра",
    },
    {
        "name": "Румынская тяга с гантелями",
        "category": ExerciseCategory.deadlift,
        "primary_muscle": TargetMuscleGroup.hamstrings,
        "is_compound": True,
        "description": "Тяга с гантелями для растяжки бицепса бедра и ягодиц",
    },
    {
        "name": "Мертвая тяга с гантелями",
        "category": ExerciseCategory.deadlift,
        "primary_muscle": TargetMuscleGroup.hamstrings,
        "is_compound": True,
        "description": "Тяга с гантелями на прямых ногах",
    },
    {
        "name": "Наклоны со штангой (Good Morning)",
        "category": ExerciseCategory.deadlift,
        "primary_muscle": TargetMuscleGroup.hamstrings,
        "is_compound": True,
        "description": "Наклоны со штангой на плечах для задней цепи мышц",
    },
    {
        "name": "Сгибания ног в тренажёре",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.hamstrings,
        "is_compound": False,
        "description": "Изолированное упражнение для бицепса бедра",
    },
    {
        "name": "Сгибания ног в тренажёре лёжа",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.hamstrings,
        "is_compound": False,
        "description": "Изолированное сгибание ног на бицепс бедра лёжа",
    },
    {
        "name": "Сгибания ног в тренажёре сидя",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.hamstrings,
        "is_compound": False,
        "description": "Изолированное сгибание ног на станке сидя",
    },

    # ─── Ягодицы (glutes) ───
    {
        "name": "Становая тяга сумо",
        "category": ExerciseCategory.deadlift,
        "primary_muscle": TargetMuscleGroup.glutes,
        "is_compound": True,
        "description": "Становая тяга со штангой широкой постановкой ног",
    },
    {
        "name": "Приседания плие с гантелью",
        "category": ExerciseCategory.squat,
        "primary_muscle": TargetMuscleGroup.glutes,
        "is_compound": True,
        "description": "Широкие приседания с гантелью с акцентом на ягодицы и приводящие мышцы",
    },
    {
        "name": "Ягодичный мостик со штангой",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.glutes,
        "is_compound": True,
        "description": "Подъем таза со штангой с упором лопатками в скамью",
    },
    {
        "name": "Отведение ноги назад в блоке",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.glutes,
        "is_compound": False,
        "description": "Махи ногой назад с манжетой на нижнем блоке",
    },

    # ─── Приводящие и отводящие (adductors & abductors) ───
    {
        "name": "Разведение ног в тренажере сидя",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.abductors,
        "is_compound": False,
        "description": "Изолированное отведение бедер на тренажере для ягодиц и отводящих",
    },
    {
        "name": "Сведение ног в тренажере сидя",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.adductors,
        "is_compound": False,
        "description": "Сведение бедер на тренажере для приводящих мышц",
    },

    # ─── Икры / Голень (calves) ───
    {
        "name": "Подъемы на носки стоя в тренажере",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.calves,
        "is_compound": False,
        "description": "Изолированный подъем на носки на икроножные мышцы стоя",
    },
    {
        "name": "Подъемы на носки сидя в тренажере",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.calves,
        "is_compound": False,
        "description": "Подъемы на носки сидя с упором коленей для камбаловидных мышц",
    },

    # ─── Грудь (chest) ───
    {
        "name": "Жим штанги лёжа",
        "category": ExerciseCategory.bench,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Классический жим штанги на горизонтальной скамье",
    },
    {
        "name": "Жим штанги на наклонной скамье (вверх)",
        "category": ExerciseCategory.bench,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Жим штанги под углом 30-45° для верхней части груди",
    },
    {
        "name": "Жим штанги на наклонной скамье",
        "category": ExerciseCategory.bench,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Жим на наклонной скамье для верха грудных",
    },
    {
        "name": "Жим штанги на наклонной скамье головой вниз",
        "category": ExerciseCategory.bench,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Жим штанги с обратным наклоном для нижней части груди",
    },
    {
        "name": "Жим гантелей лёжа",
        "category": ExerciseCategory.bench,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Горизонтальный жим гантелей с глубокой амплитудой растяжения",
    },
    {
        "name": "Жим гантелей на наклонной скамье",
        "category": ExerciseCategory.bench,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Наклонный жим гантелей для акцента на ключичную часть грудных",
    },
    {
        "name": "Жим в тренажере Смита лёжа",
        "category": ExerciseCategory.bench,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Жим лёжа в направляющих тренажера Смита",
    },
    {
        "name": "Жим в хаммере для грудных мышц",
        "category": ExerciseCategory.bench,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Жим в рычажном тренажере с независимыми рукоятками",
    },
    {
        "name": "Сведения рук в кроссовере на блоке",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": False,
        "description": "Сведение рук через стороны на блочном тренажере",
    },
    {
        "name": "Баттерфляй (сведения в тренажере Peck-Deck)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": False,
        "description": "Изолированные сведения рук в тренажере баттерфляй",
    },
    {
        "name": "Разведение гантелей лёжа на скамье",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": False,
        "description": "Разведение гантелей в стороны на горизонтальной скамье",
    },
    {
        "name": "Разведение гантелей на наклонной скамье",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": False,
        "description": "Разведение гантелей под углом 30° для верха грудных",
    },
    {
        "name": "Отжимания на брусьях",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Отжимания на брусьях с наклоном корпуса вперед",
    },
    {
        "name": "Отжимания от пола",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": True,
        "description": "Классические отжимания от пола собственным весом",
    },
    {
        "name": "Пуловер с гантелью лёжа",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.chest,
        "is_compound": False,
        "description": "Опускание гантели за голову лёжа поперек скамьи",
    },

    # ─── Широчайшие мышцы спины (lats) ───
    {
        "name": "Подтягивания",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.lats,
        "is_compound": True,
        "description": "Подтягивания на турнике широким хватом",
    },
    {
        "name": "Подтягивания обратным хватом",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.lats,
        "is_compound": True,
        "description": "Подтягивания на турнике супинированным хватом с включением бицепса",
    },
    {
        "name": "Тяга верхнего блока к груди",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.lats,
        "is_compound": True,
        "description": "Тяга вертикального блока к груди широким хватом",
    },
    {
        "name": "Тяга верхнего блока параллельным хватом",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.lats,
        "is_compound": True,
        "description": "Вертикальная тяга блока узкой нейтральной рукоятью",
    },
    {
        "name": "Пуловер на верхнем блоке стоя",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.lats,
        "is_compound": False,
        "description": "Изолированное отведение рук вниз на блоке с канатом",
    },
    {
        "name": "Тяга гантели к поясу одной рукой",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.lats,
        "is_compound": True,
        "description": "Тяга гантели в упоре на скамью с акцентом на широчайшие",
    },

    # ─── Верх спины и трапеции (upper_back) ───
    {
        "name": "Тяга штанги в наклоне",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.upper_back,
        "is_compound": True,
        "description": "Тяга штанги к поясу в наклоне",
    },
    {
        "name": "Тяга штанги Пендли (Pendlay Row)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.upper_back,
        "is_compound": True,
        "description": "Взрывная тяга штанги с пола в параллельном наклоне",
    },
    {
        "name": "Тяга Т-грифа в тренажере",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.upper_back,
        "is_compound": True,
        "description": "Тяга Т-образного грифа с упором грудью в тренажере",
    },
    {
        "name": "Тяга горизонтального блока к поясу",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.upper_back,
        "is_compound": True,
        "description": "Тяга нижнего блока к животу сидя",
    },
    {
        "name": "Шраги со штангой стоя",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.upper_back,
        "is_compound": False,
        "description": "Пожимания плечами со штангой для трапеций",
    },
    {
        "name": "Шраги с гантелями стоя",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.upper_back,
        "is_compound": False,
        "description": "Пожимания плечами с гантелями стоя",
    },

    # ─── Поясница и разгибатели спины (lower_back) ───
    {
        "name": "Становая тяга классическая",
        "category": ExerciseCategory.deadlift,
        "primary_muscle": TargetMuscleGroup.lower_back,
        "is_compound": True,
        "description": "Классическая становая тяга со штангой",
    },
    {
        "name": "Гиперэкстензия для спины",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.lower_back,
        "is_compound": False,
        "description": "Разгибания спины на наклонной скамье 45°",
    },

    # ─── Передняя дельта (front_delts) ───
    {
        "name": "Жим штанги стоя (армейский жим)",
        "category": ExerciseCategory.overhead_press,
        "primary_muscle": TargetMuscleGroup.front_delts,
        "is_compound": True,
        "description": "Базовый жим штанги над головой стоя",
    },
    {
        "name": "Жим гантелей сидя",
        "category": ExerciseCategory.overhead_press,
        "primary_muscle": TargetMuscleGroup.front_delts,
        "is_compound": True,
        "description": "Жим гантелей над головой сидя со спинкой",
    },
    {
        "name": "Жим гантелей стоя",
        "category": ExerciseCategory.overhead_press,
        "primary_muscle": TargetMuscleGroup.front_delts,
        "is_compound": True,
        "description": "Жим гантелей над головой в положении стоя",
    },
    {
        "name": "Жим Арнольда с гантелями",
        "category": ExerciseCategory.overhead_press,
        "primary_muscle": TargetMuscleGroup.front_delts,
        "is_compound": True,
        "description": "Жим гантелей с разворотом кистей при подъеме",
    },
    {
        "name": "Жим штанги из-за головы сидя",
        "category": ExerciseCategory.overhead_press,
        "primary_muscle": TargetMuscleGroup.front_delts,
        "is_compound": True,
        "description": "Жим штанги из-за головы на скамье со спинкой",
    },
    {
        "name": "Жим в тренажере для плеч сидя",
        "category": ExerciseCategory.overhead_press,
        "primary_muscle": TargetMuscleGroup.front_delts,
        "is_compound": True,
        "description": "Жим над головой в рычажном тренажере",
    },
    {
        "name": "Подъемы гантелей перед собой",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.front_delts,
        "is_compound": False,
        "description": "Попеременный подъем гантелей вперед на переднюю дельту",
    },

    # ─── Средняя дельта (middle_delts) ───
    {
        "name": "Разведение гантелей в стороны",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.middle_delts,
        "is_compound": False,
        "description": "Изолированное упражнение для средних дельт",
    },
    {
        "name": "Махи одной рукой в нижнем блоке кроссовера",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.middle_delts,
        "is_compound": False,
        "description": "Отвод руки в сторону на блоке с постоянным натяжением",
    },
    {
        "name": "Тяга штанги к подбородку (протяжка)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.middle_delts,
        "is_compound": True,
        "description": "Подъем штанги к подбородку средним хватом стоя",
    },

    # ─── Задняя дельта (rear_delts) ───
    {
        "name": "Махи гантелями в наклоне",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.rear_delts,
        "is_compound": False,
        "description": "Разведение гантелей в стороны в наклоне на заднюю дельту",
    },
    {
        "name": "Тяга каната к лицу (Face Pull) на блоке",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.rear_delts,
        "is_compound": False,
        "description": "Тяга каната верхнего блока к глазам для задних дельт",
    },
    {
        "name": "Обратный баттерфляй в тренажере",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.rear_delts,
        "is_compound": False,
        "description": "Разведение рук назад в тренажере Peck-Deck на заднюю дельту",
    },

    # ─── Бицепс (biceps) ───
    {
        "name": "Сгибания рук со штангой",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.biceps,
        "is_compound": False,
        "description": "Изолированное упражнение для бицепса со штангой",
    },
    {
        "name": "Сгибания рук с EZ-грифом стоя",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.biceps,
        "is_compound": False,
        "description": "Подъем изогнутого EZ-грифа стоя с анатомическим хватом",
    },
    {
        "name": "Сгибания рук с гантелями с супинацией",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.biceps,
        "is_compound": False,
        "description": "Попеременный подъем гантелей стоя с разворотом кисти",
    },
    {
        "name": "Сгибания рук «Молот» с гантелями",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.biceps,
        "is_compound": False,
        "description": "Сгибания нейтральным хватом молот для бицепса и брахиалиса",
    },
    {
        "name": "Сгибания рук на скамье Скотта",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.biceps,
        "is_compound": False,
        "description": "Сгибания со штангой или гантелями на изолирующей парте Скотта",
    },
    {
        "name": "Концентрированные сгибания с гантелью",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.biceps,
        "is_compound": False,
        "description": "Сгибание руки с гантелью в упоре локтем в бедро сидя",
    },
    {
        "name": "Сгибания рук на нижнем блоке",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.biceps,
        "is_compound": False,
        "description": "Сгибания на бицепс с рукоятью на нижнем блоке",
    },

    # ─── Трицепс (triceps) ───
    {
        "name": "Жим штанги узким хватом",
        "category": ExerciseCategory.bench,
        "primary_muscle": TargetMuscleGroup.triceps,
        "is_compound": True,
        "description": "Жим штанги лёжа узким хватом с фокусом на трицепс",
    },
    {
        "name": "Разгибания рук на блоке (трицепс)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.triceps,
        "is_compound": False,
        "description": "Изолированное упражнение для трицепса",
    },
    {
        "name": "Разгибания рук на блоке с канатной рукоятью",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.triceps,
        "is_compound": False,
        "description": "Разгибания вниз на блоке с канатом на латеральную головку трицепса",
    },
    {
        "name": "Французский жим со штангой лёжа",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.triceps,
        "is_compound": False,
        "description": "Опускание EZ-штанги ко лбу на горизонтальной скамье",
    },
    {
        "name": "Французский жим с гантелью из-за головы",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.triceps,
        "is_compound": False,
        "description": "Разгибание гантели двумя руками из-за головы сидя",
    },
    {
        "name": "Отжимания на брусьях (трицепс)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.triceps,
        "is_compound": True,
        "description": "Вертикальные отжимания на брусьях узким хватом с фокусом на трицепс",
    },
    {
        "name": "Разгибания рук назад с гантелью (Kickback)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.triceps,
        "is_compound": False,
        "description": "Разгибание руки назад с гантелью в наклоне",
    },

    # ─── Предплечья (forearms) ───
    {
        "name": "Сгибания запястий со штангой сидя",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.forearms,
        "is_compound": False,
        "description": "Изолированные сгибания предплечий со штангой сидя на скамье",
    },
    {
        "name": "Удержание тяжелых гантелей (хват фермера)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.forearms,
        "is_compound": False,
        "description": "Статическое удержание веса для силы хвата и предплечий",
    },

    # ─── Пресс / Кор (abs) ───
    {
        "name": "Планка",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.abs,
        "is_compound": False,
        "description": "Статическое упражнение для кора",
    },
    {
        "name": "Боковая планка",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.abs,
        "is_compound": False,
        "description": "Статическое удержание на одном локте для косых мышц живота",
    },
    {
        "name": "Подъем ног в висе на турнике",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.abs,
        "is_compound": True,
        "description": "Динамический подъем прямых ног или коленей к груди в висе",
    },
    {
        "name": "Скручивания на наклонной скамье",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.abs,
        "is_compound": False,
        "description": "Классические скручивания на римском стуле или наклонной скамье",
    },
    {
        "name": "Скручивания на верхнем блоке («Молитва»)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.abs,
        "is_compound": False,
        "description": "Скручивания с канатом на верхнем блоке стоя на коленях",
    },
    {
        "name": "Ролик для пресса (гимнастическое колесо)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.abs,
        "is_compound": True,
        "description": "Выкатывания вперед с гимнастическим роликом с колен",
    },
    {
        "name": "Повороты корпуса «Русский твист»",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.abs,
        "is_compound": False,
        "description": "Повороты корпуса сидя с отягощением для косых мышц",
    },
    {
        "name": "Скручивания в тренажере для пресса",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.abs,
        "is_compound": False,
        "description": "Сгибание корпуса с отягощением в специальном тренажере",
    },

    # ─── Шея (neck) ───
    {
        "name": "Сгибания и разгибания шеи лёжа с отягощением",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.neck,
        "is_compound": False,
        "description": "Упражнение для укрепления мышечного корсета шеи с легким блином",
    },

    # ─── Тяжелая атлетика (olympic) ───
    {
        "name": "Взятие штанги на грудь (Power Clean)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.olympic,
        "is_compound": True,
        "description": "Тяжелоатлетический подрыв и взятие штанги на грудь в полуприсед",
    },
    {
        "name": "Рывок штанги (Snatch)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.olympic,
        "is_compound": True,
        "description": "Классический тяжелоатлетический рывок штанги над головой в один прием",
    },

    # ─── Всё тело (full_body) ───
    {
        "name": "Махи гирей двумя руками (Kettlebell Swing)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.full_body,
        "is_compound": True,
        "description": "Взрывное тазово-доминантное движение с гирей",
    },
    {
        "name": "Бёрпи (Burpee)",
        "category": ExerciseCategory.accessory,
        "primary_muscle": TargetMuscleGroup.full_body,
        "is_compound": True,
        "description": "Комплексное функциональное упражнение для всего тела",
    },
]


async def seed_exercises() -> None:
    """
    Заполнить таблицу exercises базовыми упражнениями.

    Добавляет недостающие упражнения, если их ещё нет в базе данных,
    и актуализирует primary_muscle у уже существующих упражнений.
    """
    async with async_session_factory() as session:
        stmt = select(Exercise)
        result = await session.execute(stmt)
        existing_exercises = {ex.name: ex for ex in result.scalars().all()}

        added_count = 0
        updated_count = 0

        for ex_data in BASE_EXERCISES:
            if ex_data["name"] in existing_exercises:
                ex = existing_exercises[ex_data["name"]]
                if ex.primary_muscle != ex_data["primary_muscle"]:
                    ex.primary_muscle = ex_data["primary_muscle"]
                    updated_count += 1
            else:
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
                existing_exercises[ex_data["name"]] = exercise
                added_count += 1

        if added_count > 0 or updated_count > 0:
            await session.commit()

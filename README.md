# 🏋️ PeakLift — Веб-сервис персонального планирования и авторегуляции силовой нагрузки

> **Тема выпускной квалификационной работы (ВКР):**  
> *«Проектирование и разработка программного модуля персонального планирования силовой нагрузки»*

PeakLift — это современный полнофункциональный веб-сервис для силовых атлетов и тренеров (аналог Boostcamp / RP Hypertrophy), реализующий научный подход к авторегуляции тренировочного процесса на основе субъективной шкалы восприятия нагрузки (RPE / RIR), ансамблевого прогнозирования одноповторного максимума ($e1RM$) и мониторинга кумулятивного утомления (Deload-детекция).

---

## 1. Архитектура и стек технологий

```mermaid
flowchart TD
    subgraph Client ["Frontend: React 18+ SPA (Mobile-First)"]
        UI["React UI (Tailwind CSS + Lucide Icons)"]
        Zustand["Zustand State (Active Session + Rest Timer)"]
        TanStack["TanStack Query v5 (Server Cache)"]
        Recharts["Recharts Analytics (e1RM & Hard Sets)"]
        i18n["i18next (Двуязычный интерфейс: RU / EN)"]
    end

    subgraph Gateway ["Reverse Proxy / Web Server"]
        Nginx["Nginx Reverse Proxy (Port 3000 / 80)"]
    end

    subgraph Backend ["Backend: FastAPI (Python 3.11+, ASGI Uvicorn)"]
        API["API Routers v1 (Auth, Exercises, Programs, Sessions, Analytics)"]
        JWT["OAuth2 / JWT Security (Access 60m + Refresh 30d HttpOnly)"]
        MathEngine["Math & Autoregulation Engine (e1RM, ΔRPE, Deload)"]
        UoW["SQLAlchemy 2.0 Async (Unit of Work)"]
    end

    subgraph Storage ["Database: PostgreSQL 16"]
        PG[("PostgreSQL 16 (ACID, JSONB, Indexes)")]
    end

    UI --> Nginx
    Nginx -->|HTTPS / JSON / Bearer| API
    API --> JWT
    API --> MathEngine
    API --> UoW
    UoW -->|AsyncPG Pool| PG
```

### Стек:
- **Frontend:** React 18+, Vite, TypeScript, Tailwind CSS, TanStack Query v5, Zustand, Recharts, i18next (RU/EN), Lucide Icons.
- **Backend:** Python 3.11+, FastAPI (полная асинхронность `async`/`await`), Uvicorn, Pydantic v2.
- **ORM & Миграции:** SQLAlchemy 2.0 (Declarative Base, asyncpg), Alembic.
- **База данных:** PostgreSQL 16 (с поддержкой JSONB и индексами).
- **Контейнеризация:** Docker & Docker Compose.

---

## 2. Структура реляционной базы данных (7 таблиц)

```mermaid
erDiagram
    users ||--o{ programs : creates
    users ||--o{ exercises : custom
    users ||--o{ workout_sessions : executes
    programs ||--|{ workouts : contains
    workouts ||--|{ workout_exercises : includes
    exercises ||--o{ workout_exercises : referenced_by
    exercises ||--o{ session_sets : referenced_by
    workout_sessions ||--|{ session_sets : records
    workout_sessions }o--|| workouts : based_on
```

1. **`users`** — аккаунты атлетов, роль (`athlete`, `coach`, `admin`), коэффициент чувствительности `sensitivity_k` (по умолч. 0.030) и шаг дисков `weight_step` (2.50 кг).
2. **`exercises`** — системный каталог и пользовательские упражнения, мышечные группы (`chest`, `back`, `quads`, `hamstrings`, `glutes`, `shoulders`, `arms`, `core`), категории (`squat`, `bench`, `deadlift`, `overhead_press`, `accessory`).
3. **`programs`** — шаблоны программ, тип периодизации (`linear`, `dup`, `block`), количество микроциклов, метаданные `meta_params` (JSONB).
4. **`workouts`** — тренировочные дни программы (`day_number`, `order_index`, `title`).
5. **`workout_exercises`** — упражнения дня, целевое число подходов (`target_sets_count`), повторений (`target_reps`), плановый RPE (`target_rpe`, по умолч. 8.0) и секунды отдыха (`rest_seconds`).
6. **`workout_sessions`** — фактические тренировки атлета, готовность (`readiness_score` 1–10), суммарный тоннаж (`total_tonnage`), количество тяжёлых сетов (`hard_sets_count`).
7. **`session_sets`** — ядро расчетов авторегуляции: план (`plan_weight`, `plan_reps`, `plan_rpe`), факт (`fact_weight`, `fact_reps`, `fact_rpe`, `fact_rir`), результаты математического движка (`delta_rpe`, `computed_e1rm`, `recommended_next_weight`).

---

## 3. Математический движок и алгоритмы авторегуляции

Модуль: `backend/app/services/math_engine.py`

### 3.1. Ансамблевый расчёт $e1RM$ с фактором утомления $RIR$
Эффективное число повторений до отказа:
$$RIR_{fact} = 10.0 - RPE_{fact}$$
$$R_{eff} = R_{fact} + RIR_{fact}$$

При $R_{eff} = 1.0 \implies e1RM = W_{fact}$.  
При $1 < R_{eff} \le 12$ вычисляется средневзвешенный ансамбль четырёх биомеханических формул:
- **Эпли (Epley):** $e1RM_1 = W \cdot (1 + R_{eff} / 30)$
- **Бжицки (Brzycki):** $e1RM_2 = \frac{W}{1.0278 - 0.0278 \cdot R_{eff}}$
- **Уоттен (Wathan):** $e1RM_3 = \frac{100 \cdot W}{48.8 + 53.8 \cdot e^{-0.075 \cdot R_{eff}}}$
- **Ломбарди (Lombardi):** $e1RM_4 = W \cdot R_{eff}^{0.10}$

$$e1RM = \frac{e1RM_1 + e1RM_2 + e1RM_3 + e1RM_4}{4}$$

*Примечание:* При $R_{eff} > 15$ расчет блокируется как недостоверный для силовой зоны.

### 3.2. Алгоритм оперативной авторегуляции ($\Delta RPE$ и $W_{next}$)
Сигнал рассогласования:
$$\Delta RPE = RPE_{fact} - RPE_{plan}$$

Неокруглённый расчет веса:
$$W_{raw} = W_{fact} \cdot (1 - \Delta RPE \cdot k)$$

Округление под реальный шаг блинов штанги:
$$W_{next} = \text{round}\left(\frac{W_{raw}}{step}\right) \cdot step$$

**Защитные ограничители (Safety Guards):**
- Максимальный прирост за 1 сет: не более $+5\%$ от текущего веса.
- При $\Delta RPE \ge +2.0$ (критический перегруз): принудительное снижение веса минимум на $7.5\%$ и рекомендация внеочередного отдыха $300$ с.

### 3.3. Мониторинг кумулятивного переутомления и триггеры Deload
- **Триггер 1:** $\overline{\Delta RPE} \ge +0.75$ на протяжении 6 рабочих подходов подряд.
- **Триггер 2:** Падение $e1RM \ge 4.5\%$ при $RPE \ge 9.0$ в двух последовательных тренировках.
- **Действие:** Выставление флага `needs_deload = True`, рекомендация снижения Hard Sets на $40\%$ и рабочих весов на $10\%$.

### 3.4. Учёт недельного объёма (Hard Sets)
Подход классифицируется как Hard Set ($S_{eff} = 1$), если:
$$\text{set\_type} == \text{'work'} \quad \text{AND} \quad RPE_{fact} \ge 6.5 \quad (RIR \le 3.5)$$
- **Норматив:** 10–20 сетов на мышечную группу в неделю.
- **Превышение:** $> 22$ сетов генерирует предупреждение о риске локального перетренирования.

---

## 4. Запуск и развёртывание

### Вариант 1: Запуск всего стека через Docker Compose (Рекомендуемый)

Убедитесь, что запущен Docker Desktop, и выполните в корне проекта:
```bash
docker compose up --build
```
После запуска будут доступны:
- 🌐 **Frontend SPA:** [http://localhost:3000](http://localhost:3000)
- 🚀 **FastAPI Swagger Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)
- 🗄️ **PostgreSQL 16:** `localhost:5432` (`gym_user` / `gym_pass_2024`, база `gym_app`)

---

### Вариант 2: Локальный запуск для разработки

#### 1. База данных и Бэкенд (FastAPI)
```bash
# Перейдите в каталог backend
cd backend

# Установите зависимости
pip install -r requirements.txt

# Примените миграции Alembic
alembic upgrade head

# Запустите сервер FastAPI
uvicorn app.main:app --reload --port 8000
```

#### 2. Запуск тестов математического движка (pytest)
```bash
cd backend
pytest tests/test_math_engine.py -v
```

#### 3. Фронтенд (React + Vite)
```bash
# Перейдите в каталог frontend
cd frontend

# Установите зависимости (если еще не установлены)
npm install

# Запустите сервер разработки Vite
npm run dev
```
Фронтенд откроется по адресу: [http://localhost:5173](http://localhost:5173).

---

## 5. Основные REST API эндпоинты

| Метод | URL | Описание |
| :--- | :--- | :--- |
| **POST** | `/api/v1/auth/register` | Регистрация нового атлета (с параметрами $k$ и $step$) |
| **POST** | `/api/v1/auth/login` | Вход в систему и получение пары JWT токенов |
| **POST** | `/api/v1/auth/refresh` | Обновление Access токена по Refresh токену |
| **GET** | `/api/v1/auth/me` | Получение профиля текущего пользователя |
| **PUT** | `/api/v1/auth/settings` | Обновление настроек авторегуляции ($k$, $step$) |
| **GET** | `/api/v1/exercises` | Каталог упражнений с фильтром по мышцам и категориям |
| **POST** | `/api/v1/exercises` | Создание пользовательского упражнения |
| **GET** | `/api/v1/programs` | Список программ пользователя |
| **POST** | `/api/v1/programs` | Создание программы с тренировочными днями |
| **GET** | `/api/v1/programs/{id}` | Детали программы с упражнениями |
| **POST** | `/api/v1/sessions/start` | Старт сессии по шаблону тренировки |
| **GET** | `/api/v1/sessions/{id}` | Детали активной тренировочной сессии |
| **POST** | `/api/v1/sessions/{id}/sets/{set_id}/complete` | **Завершение сета и запуск авторегуляции** |
| **POST** | `/api/v1/sessions/{id}/finish` | Завершение сессии, фиксация readiness score (1-10) |
| **GET** | `/api/v1/analytics/e1rm-trend` | Временной ряд e1RM по упражнению за 30d/90d/180d |
| **GET** | `/api/v1/analytics/hard-sets-weekly` | Недельное распределение Hard Sets по мышцам |
| **GET** | `/api/v1/analytics/fatigue-status` | Индекс утомления и рекомендации по Deload |

---

## 6. Демонстрационный сценарий работы (Request Lifecycle)

1. **Регистрация / Вход:** Атлет регистрируется, указывая $k=0.030$ и $step=2.5$ кг.
2. **Выбор программы:** В каталоге создается или выбирается программа периодизации (например, DUP 4 недели).
3. **Старт тренировки:** Атлет нажимает «Начать тренировку». Автоматически создается сессия с плановыми подходами.
4. **Выполнение подхода в зале:**
   - Плановый сет: 100 кг $\times$ 5 повторений @ плановый RPE 8.0.
   - Атлет выполнил: 100 кг $\times$ 5 повторений, но сет оказался тяжелее — нажал кнопку **RPE 9.0** и «Завершить сет».
5. **Мгновенный отклик авторегуляции:**
   - $RIR = 10.0 - 9.0 = 1.0 \implies R_{eff} = 5 + 1 = 6.0$.
   - $e1RM = 100 \cdot (1 + 6/30) = 120.0$ кг.
   - $\Delta RPE = 9.0 - 8.0 = +1.0$.
   - $W_{raw} = 100 \cdot (1 - 1.0 \cdot 0.030) = 97.0$ кг.
   - $W_{next} = \text{round}(97.0 / 2.5) \cdot 2.5 = 97.5$ кг.
   - **В интерфейсе:** мгновенно запускается Floating Rest Timer на 180 с (с аудио- и вибросигналом по окончании), а в следующий подход автоматически подставляется скорректированный вес **97.5 кг** с бейджем $\downarrow -2.5$ кг.
6. **Аналитика:** На экране аналитики отображаются интерактивные графики кривой силы $e1RM$ и столбцы распределения недельного объёма Hard Sets с предупреждениями о недовосстановлении.


# Chart Log

Full-stack демо: бэкенд на **NestJS + TypeORM + PostgreSQL** с документацией
**Swagger**, и фронтенд на **React (Vite) + SWR + ApexCharts**, который рисует
четыре time-series (Cost, CPA, ROI confirmed, Conversions) в виде одного
смешанного графика.

```
clean-short-chart/
├── backend/         API на NestJS (TypeORM + Postgres + Swagger)
├── frontend/        React + Vite + SWR + ApexCharts
├── docker-compose.yml   backend + postgres
├── env.example      вся конфигурация (скопировать в .env)
└── README.md
```

Все порты и креды задаются через переменные окружения. См.
[`env.example`](env.example).

---

## 1. Конфигурация

Скопируйте пример env-файла и при необходимости поправьте значения:

```bash
cp env.example .env
```

| Переменная | По умолчанию | Назначение |
|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | postgres / postgres / chartlog | Креды БД |
| `DB_EXTERNAL_PORT` | 5432 | Порт Postgres на хосте |
| `DB_HOST` | db | Хост БД, к которому подключается бэкенд (имя сервиса в compose) |
| `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | … | Подключение бэкенд → БД |
| `PORT` | 3000 | Порт API внутри контейнера |
| `BACKEND_EXTERNAL_PORT` | 3000 | Порт API на хосте |
| `SWAGGER_PATH` | docs | Путь к Swagger UI |
| `FRONTEND_PORT` | 5173 | Порт dev-сервера Vite |
| `VITE_API_URL` | http://localhost:3000 | Базовый URL API, который использует браузер |

---

## 2. Запуск бэкенда и БД через Docker Compose

```bash
docker compose up -d --build
```

Поднимаются два сервиса:

- **db** — PostgreSQL (`localhost:${DB_EXTERNAL_PORT}`)
- **backend** — API на NestJS (`localhost:${BACKEND_EXTERNAL_PORT}`)

Схема БД создаётся автоматически при первом запуске (`synchronize: true`).

Проверить, что всё поднялось:

```bash
curl http://localhost:3000/chart-log
```

Остановить:

```bash
docker compose down          # сохранить данные
docker compose down -v       # также удалить volume с БД
```

---

## 3. Наполнение БД seed-данными

Seed-скрипт делает upsert пяти записей (10–14 июня 2026). Он **идемпотентный** —
повторный запуск обновляет эти дни, а не создаёт дубли.

Запуск внутри работающего контейнера бэкенда:

```bash
docker compose exec backend npm run seed
```

Либо локально (нужна доступная БД; по умолчанию используется `localhost:5432`):

```bash
cd backend
npm install
npm run seed
```

Seed-данные:

| date | cost | cpa | roi_confirmed | conversion |
|---|---|---|---|---|
| 10.06.2026 | 2.04 | 0.68 | 610.78 | 3 |
| 11.06.2026 | 25.85 | 0.86 | 180.50 | 30 |
| 12.06.2026 | 44.36 | 1.23 | 161.47 | 36 |
| 13.06.2026 | 55.65 | 0.79 | 56.33 | 70 |
| 14.06.2026 | 63.75 | 0.71 | 357.25 | 90 |

---

## 4. Запуск фронтенда

Фронтенд работает локально и обращается к API по адресу из `.env` (`VITE_API_URL`):

```bash
cd frontend
npm install
npm run dev
```

Откройте напечатанный в консоли URL (по умолчанию <http://localhost:5173>).

На странице рисуется один график с четырьмя сериями, каждая своим типом:

- **Cost** — area (область)
- **CPA** — spline (сглаженная линия)
- **ROI confirmed** — line (прямая линия, на отдельной оси)
- **Conversions** — bar (столбцы)

При наведении на точку показывается стилизованная карточка-тултип
(дата + значения по каждой метрике).

---

## API

Базовый URL: `http://localhost:${BACKEND_EXTERNAL_PORT}` (по умолчанию `:3000`).
Интерактивный Swagger UI: `http://localhost:3000/docs`.

### Сущность: `chart-log`

| Поле | Тип | Примечание |
|---|---|---|
| `id` | integer | первичный ключ |
| `date` | date | **уникально по календарному дню** (время игнорируется) |
| `cost` | numeric(12,2) | |
| `cpa` | numeric(12,2) | |
| `roi_confirmed` | numeric(12,2) | |
| `conversion` | integer | |
| `createdAt` / `updatedAt` | timestamp | проставляются автоматически |

### Ручки

| Метод | Путь | Описание |
|---|---|---|
| `POST` | `/chart-log` | **Upsert по дню.** Создаёт запись или обновляет существующую за этот календарный день. Дублей по дате нет. |
| `GET` | `/chart-log` | Список всех записей, по возрастанию даты |
| `GET` | `/chart-log/:id` | Получить одну запись |
| `PATCH` | `/chart-log/:id` | Обновить запись (перенос на занятый день сворачивается в запись этого дня) |
| `DELETE` | `/chart-log/:id` | Удалить запись (204) |

**Логика upsert:** `date` хранится как SQL-тип `date` (без времени), поэтому
каждый календарный день уникален. Повторный POST на ту же дату обновляет
существующую запись, а не создаёт дубль.

#### Примеры

```bash
# Создание / upsert
curl -X POST http://localhost:3000/chart-log \
  -H 'Content-Type: application/json' \
  -d '{"date":"2026-06-14","cost":63.75,"cpa":0.71,"roi_confirmed":357.25,"conversion":90}'

# Повторный POST на ту же дату — обновляет (без дубля)
curl -X POST http://localhost:3000/chart-log \
  -H 'Content-Type: application/json' \
  -d '{"date":"2026-06-14","cost":99.99,"cpa":1.00,"roi_confirmed":400.00,"conversion":100}'

# Список
curl http://localhost:3000/chart-log

# Обновление по id
curl -X PATCH http://localhost:3000/chart-log/1 \
  -H 'Content-Type: application/json' \
  -d '{"cost":50.00}'

# Удаление
curl -X DELETE http://localhost:3000/chart-log/1
```

---

## Стек технологий

| Слой | Технологии |
|---|---|
| Бэкенд | NestJS 10, TypeORM 0.3, PostgreSQL 16 |
| Документация API | Swagger (`@nestjs/swagger`) по пути `/docs` |
| Фронтенд | React 18, Vite 5, SWR (загрузка данных), ApexCharts |
| Инфраструктура | Docker Compose (backend + db) |

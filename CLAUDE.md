## AGENT INSTRUCTIONS
Work autonomously through all 7 stages. Do not ask clarifying questions.
Make all architectural decisions yourself based on this document.
If something is unclear — choose the simpler option and proceed.
Implement everything: backend (Django) + frontend (React) + Docker.

# CLAUDE.md — Intelligent Industrial Safety Compliance System
## Automated PPE Detection Using Computer Vision

> **Дипломный проект** | School of IT & Engineering | 6B06101 Information Systems  
> **Студент:** Napylov Ivan | **Научный руководитель:** Azamat Serek

---

## 📋 КОНТЕКСТ И ЦЕЛЬ ПРОЕКТА

Разработка интеллектуальной системы автоматизированного мониторинга промышленной безопасности с использованием компьютерного зрения. Система детектирует нарушения ношения СИЗ (каски, жилеты, очки, перчатки, ботинки, маски) в реальном времени, уведомляет ответственных и генерирует аналитические отчёты.

**Стек технологий:**
- **AI/CV:** YOLOv8 (или Qwen-3, по результатам бенчмарка) + Python + PyTorch + OpenCV
- **Backend:** Django + Django REST Framework + Django Channels (WebSocket) + PostgreSQL
- **Frontend:** React.js + Chart.js/Recharts + Axios + WebSocket Client
- **Инфраструктура:** Docker + Docker Compose
- **Auth:** JWT + RBAC (роли: Admin, Safety Officer)

---

## ⚠️ КРИТИЧЕСКИЕ ТРЕБОВАНИЯ (AUTO-FAIL если отсутствует)

Согласно требованиям научного руководителя, следующее обязательно:

- [x] Аутентификация: регистрация, login/logout, JWT
- [x] Минимум 2 роли: `Admin` и `Safety Officer` с разграничением доступа
- [x] ≥ 5 полноценных страниц (реализовано 10)
- [x] Backend: REST API (17+ endpoints) + WebSocket + PostgreSQL (6+ таблиц)
- [x] AI-модуль интегрирован в систему (не отдельно!)
- [x] AI ↔ Backend ↔ Frontend — связанная архитектура

---

## 🗄️ BACKEND (Django)

### Структура проекта

```
backend/
├── manage.py
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── config/
│   ├── settings.py
│   ├── urls.py
│   ├── asgi.py          # для WebSocket (Django Channels)
│   └── wsgi.py
├── apps/
│   ├── users/           # аутентификация и роли
│   ├── cameras/         # управление камерами
│   ├── violations/      # нарушения СИЗ
│   ├── notifications/   # уведомления
│   ├── reports/         # отчёты PDF/CSV
│   └── ai_engine/       # интеграция с CV-моделью
└── media/
    └── violations/      # снимки нарушений
```

### База данных — 6 таблиц (минимум)

#### 1. `users` (CustomUser)
```python
class CustomUser(AbstractUser):
    role = models.CharField(choices=['admin', 'safety_officer'], max_length=20)
    phone = models.CharField(max_length=20, blank=True)
    department = models.CharField(max_length=100, blank=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
```

#### 2. `cameras`
```python
class Camera(models.Model):
    name = models.CharField(max_length=100)
    rtsp_url = models.CharField(max_length=255)
    zone = models.CharField(max_length=100)       # зона/локация
    location = models.CharField(max_length=200)
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
```

#### 3. `violations`
```python
class Violation(models.Model):
    PPE_TYPES = [
        ('helmet', 'Helmet'), ('vest', 'Safety Vest'),
        ('goggles', 'Goggles'), ('gloves', 'Gloves'),
        ('boots', 'Safety Boots'), ('mask', 'Face Mask'),
    ]
    camera = models.ForeignKey(Camera, on_delete=models.CASCADE, related_name='violations')
    ppe_type = models.CharField(choices=PPE_TYPES, max_length=20)
    confidence = models.FloatField()               # уверенность модели (0.0–1.0)
    snapshot = models.ImageField(upload_to='violations/%Y/%m/%d/')
    bbox = models.JSONField()                      # координаты bounding box
    zone = models.CharField(max_length=100)
    detected_at = models.DateTimeField(auto_now_add=True)
    is_reviewed = models.BooleanField(default=False)
    reviewed_by = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True)
```

#### 4. `notifications`
```python
class Notification(models.Model):
    violation = models.ForeignKey(Violation, on_delete=models.CASCADE)
    recipient = models.ForeignKey(CustomUser, on_delete=models.CASCADE)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    sent_at = models.DateTimeField(auto_now_add=True)
```

#### 5. `reports`
```python
class Report(models.Model):
    FORMAT_CHOICES = [('pdf', 'PDF'), ('csv', 'CSV')]
    title = models.CharField(max_length=200)
    format = models.CharField(choices=FORMAT_CHOICES, max_length=5)
    date_from = models.DateField()
    date_to = models.DateField()
    generated_by = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True)
    file = models.FileField(upload_to='reports/')
    generated_at = models.DateTimeField(auto_now_add=True)
```

#### 6. `detection_sessions`
```python
class DetectionSession(models.Model):
    camera = models.ForeignKey(Camera, on_delete=models.CASCADE)
    started_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    total_frames = models.IntegerField(default=0)
    total_violations = models.IntegerField(default=0)
    model_version = models.CharField(max_length=50)   # 'yolov8' или 'qwen3'
    fps = models.FloatField(null=True)
```

---

### REST API — 17+ endpoints

#### Аутентификация (`/api/auth/`)
| Метод | URL | Описание | Роль |
|-------|-----|----------|------|
| POST | `/api/auth/register/` | Регистрация нового пользователя | — |
| POST | `/api/auth/login/` | Вход, возвращает JWT токены | — |
| POST | `/api/auth/logout/` | Инвалидация токена | Любой |
| POST | `/api/auth/token/refresh/` | Обновление access-токена | Любой |
| GET | `/api/auth/me/` | Профиль текущего пользователя | Любой |

#### Пользователи (`/api/users/`) — только Admin
| Метод | URL | Описание |
|-------|-----|----------|
| GET | `/api/users/` | Список всех пользователей |
| POST | `/api/users/` | Создать пользователя |
| GET | `/api/users/{id}/` | Детали пользователя |
| PATCH | `/api/users/{id}/` | Изменить роль/данные |
| DELETE | `/api/users/{id}/` | Удалить пользователя |

#### Камеры (`/api/cameras/`)
| Метод | URL | Описание | Роль |
|-------|-----|----------|------|
| GET | `/api/cameras/` | Список всех камер | Оба |
| POST | `/api/cameras/` | Добавить камеру | Admin |
| GET | `/api/cameras/{id}/` | Детали камеры | Оба |
| PATCH | `/api/cameras/{id}/` | Обновить камеру | Admin |
| DELETE | `/api/cameras/{id}/` | Удалить камеру | Admin |
| POST | `/api/cameras/{id}/start/` | Запустить детекцию | Admin |
| POST | `/api/cameras/{id}/stop/` | Остановить детекцию | Admin |

#### Нарушения (`/api/violations/`)
| Метод | URL | Описание | Роль |
|-------|-----|----------|------|
| GET | `/api/violations/` | Список нарушений (фильтры: date, type, camera, zone) | Оба |
| GET | `/api/violations/{id}/` | Детали нарушения + snapshot | Оба |
| PATCH | `/api/violations/{id}/review/` | Отметить как проверенное | Safety Officer |
| GET | `/api/violations/stats/` | Статистика по типам, зонам, дням | Оба |

#### Уведомления (`/api/notifications/`)
| Метод | URL | Описание |
|-------|-----|----------|
| GET | `/api/notifications/` | Мои уведомления |
| PATCH | `/api/notifications/{id}/read/` | Отметить прочитанным |
| PATCH | `/api/notifications/read-all/` | Все прочитанными |

#### Отчёты (`/api/reports/`)
| Метод | URL | Описание |
|-------|-----|----------|
| GET | `/api/reports/` | История отчётов |
| POST | `/api/reports/generate/` | Сгенерировать PDF или CSV |
| GET | `/api/reports/{id}/download/` | Скачать файл |

---

### WebSocket — Django Channels

**URL:** `ws://host/ws/violations/`

```python
# consumers.py
class ViolationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        await self.channel_layer.group_add("violations_live", self.channel_name)
        await self.accept()

    async def violation_detected(self, event):
        await self.send(text_data=json.dumps({
            "type": "violation",
            "camera_id": event["camera_id"],
            "ppe_type": event["ppe_type"],
            "zone": event["zone"],
            "confidence": event["confidence"],
            "snapshot_url": event["snapshot_url"],
            "timestamp": event["timestamp"],
        }))
```

**Когда AI детектирует нарушение** → сохраняет в БД → отправляет в channel_layer → все подключённые клиенты получают event мгновенно.

---

### AI Engine (интеграция в Backend)

```python
# apps/ai_engine/detector.py
import cv2
from ultralytics import YOLO
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

class PPEDetector:
    def __init__(self, model_path='weights/ppe_yolov8.pt'):
        self.model = YOLO(model_path)
        self.channel_layer = get_channel_layer()
        self.PPE_CLASSES = ['helmet', 'vest', 'goggles', 'gloves', 'boots', 'mask',
                            'no-helmet', 'no-vest']  # включая негативные классы

    def process_frame(self, frame, camera_obj):
        results = self.model(frame, conf=0.5)
        violations = []
        for result in results:
            for box in result.boxes:
                cls = self.PPE_CLASSES[int(box.cls)]
                if cls.startswith('no-'):  # нарушение!
                    violation = self._save_violation(frame, box, camera_obj, cls)
                    self._broadcast_violation(violation)
                    violations.append(violation)
        return violations

    def _broadcast_violation(self, violation):
        # отправляем в WebSocket
        async_to_sync(self.channel_layer.group_send)(
            "violations_live",
            {"type": "violation_detected", **violation.to_ws_dict()}
        )
```

---

### RBAC — Разграничение доступа

```python
# permissions.py
class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return request.user.role == 'admin'

class IsSafetyOfficerOrAdmin(BasePermission):
    def has_permission(self, request, view):
        return request.user.role in ['admin', 'safety_officer']
```

**Матрица доступа:**
| Функция | Admin | Safety Officer |
|---------|-------|----------------|
| Управление пользователями | ✅ | ❌ |
| Управление камерами | ✅ | 👁 (просмотр) |
| Запуск/остановка детекции | ✅ | ❌ |
| Просмотр нарушений | ✅ | ✅ |
| Подтверждение нарушений | ✅ | ✅ |
| Генерация отчётов | ✅ | ✅ |
| Просмотр аналитики | ✅ | ✅ |
| Системные настройки | ✅ | ❌ |

---

## 🎨 FRONTEND (React)

### Структура проекта

```
frontend/
├── Dockerfile
├── package.json
├── public/
└── src/
    ├── index.jsx
    ├── App.jsx
    ├── api/
    │   ├── axios.js         # настройка Axios + JWT interceptor
    │   ├── auth.js
    │   ├── cameras.js
    │   ├── violations.js
    │   └── reports.js
    ├── hooks/
    │   ├── useAuth.js
    │   ├── useWebSocket.js  # подключение к WS
    │   └── useViolations.js
    ├── context/
    │   └── AuthContext.jsx
    ├── components/
    │   ├── Layout/
    │   │   ├── Sidebar.jsx
    │   │   ├── Navbar.jsx
    │   │   └── PrivateRoute.jsx
    │   ├── common/
    │   │   ├── LoadingSpinner.jsx
    │   │   ├── ErrorState.jsx
    │   │   └── EmptyState.jsx
    │   └── violations/
    │       ├── ViolationCard.jsx
    │       └── ViolationBadge.jsx
    └── pages/
        ├── Login.jsx           # страница 1
        ├── Register.jsx        # страница 2
        ├── Dashboard.jsx       # страница 3
        ├── LiveMonitor.jsx     # страница 4
        ├── Violations.jsx      # страница 5
        ├── ViolationDetail.jsx # страница 6
        ├── Analytics.jsx       # страница 7
        ├── Reports.jsx         # страница 8
        ├── Cameras.jsx         # страница 9 (Admin)
        ├── UserManagement.jsx  # страница 10 (Admin)
        └── Settings.jsx        # страница 11
```

---

### Страницы (10 полноценных UI-экранов)

#### 1. `/login` — Авторизация
- Форма: email + пароль
- Валидация полей
- Сохранение JWT в `localStorage`
- Редирект по роли после входа

#### 2. `/register` — Регистрация
- Поля: имя, email, пароль, подтверждение пароля, отдел
- Роль назначается Admin'ом после создания

#### 3. `/dashboard` — Главный дашборд
- Карточки-статистики: нарушений сегодня, активных камер, непрочитанных уведомлений
- График нарушений по дням (Chart.js — линейный)
- Топ нарушений по типу СИЗ (Chart.js — пончик/doughnut)
- Последние 5 нарушений (таблица)
- Индикатор подключения WebSocket (🟢 Live / 🔴 Offline)

#### 4. `/live` — Live Мониторинг
- Сетка камер (grid 2x2 или 3x2)
- Каждая камера: превью + статус + зона
- Всплывающий alert при новом нарушении через WebSocket
- Тост-уведомление с типом СИЗ и зоной

#### 5. `/violations` — Список нарушений
- Таблица с пагинацией
- Фильтры: дата от/до, тип СИЗ, камера, зона, статус (reviewed/unreviewed)
- Поиск
- Экспорт в CSV прямо со страницы
- Статус: "New" (красный), "Reviewed" (зелёный)

#### 6. `/violations/:id` — Детали нарушения
- Снимок нарушения с bounding box
- Метаданные: камера, зона, тип, уверенность модели, время
- Кнопка "Mark as Reviewed" (для Safety Officer)
- История изменений

#### 7. `/analytics` — Аналитика
- Bar chart: нарушения по дням/неделям/месяцам
- Pie chart: распределение по типам СИЗ
- Line chart: тренд нарушений
- Heatmap по зонам (таблица)
- Фильтры: диапазон дат, тип СИЗ, камера

#### 8. `/reports` — Отчёты
- Форма генерации: дата от/до, формат (PDF/CSV), фильтры
- История сгенерированных отчётов
- Кнопка скачать
- Статус генерации (в процессе / готово)

#### 9. `/cameras` — Управление камерами (Admin)
- Список камер: название, зона, RTSP-URL, статус
- Кнопки: Добавить / Редактировать / Удалить
- Кнопки: Start Detection / Stop Detection
- Модальное окно добавления/редактирования камеры

#### 10. `/users` — Управление пользователями (Admin)
- Таблица пользователей: имя, email, роль, отдел, дата создания
- Изменить роль (Admin ↔ Safety Officer)
- Удалить пользователя
- Добавить пользователя

#### 11. `/settings` — Настройки (Admin)
- Порог уверенности модели (slider, default: 0.5)
- Список активных зон
- Настройки уведомлений
- Версия модели (YOLOv8 / Qwen-3)

---

### Ключевые технические моменты Frontend

#### Axios с JWT interceptor
```javascript
// api/axios.js
const api = axios.create({ baseURL: process.env.REACT_APP_API_URL });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      // refresh token или logout
    }
    return Promise.reject(error);
  }
);
```

#### WebSocket Hook
```javascript
// hooks/useWebSocket.js
export const useWebSocket = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastViolation, setLastViolation] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const ws = new WebSocket(`ws://localhost:8000/ws/violations/?token=${token}`);
    
    ws.onopen = () => setIsConnected(true);
    ws.onclose = () => setIsConnected(false);
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'violation') setLastViolation(data);
    };
    
    return () => ws.close();
  }, []);

  return { isConnected, lastViolation };
};
```

#### Protected Routes
```javascript
// components/Layout/PrivateRoute.jsx
const PrivateRoute = ({ children, requiredRole }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (requiredRole && user.role !== requiredRole) return <Navigate to="/dashboard" />;
  return children;
};
```

#### Состояния UI (обязательно для всех страниц)
```javascript
// Шаблон для каждой страницы с данными
const [data, setData] = useState([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);

if (loading) return <LoadingSpinner />;
if (error) return <ErrorState message={error} onRetry={fetchData} />;
if (!data.length) return <EmptyState message="No violations found" />;
return <DataTable data={data} />;
```

---

## 🤖 AI / ML MODULE

### Модель
- **Выбор:** YOLOv8n или YOLOv8s (финальный выбор по бенчмарку против Qwen-3)
- **Классы (6):** `helmet`, `vest`, `goggles`, `gloves`, `boots`, `mask` + негативные варианты `no-helmet`, `no-vest`
- **Датасет:** объединённый из 8 источников, ≥25 000 изображений, YOLO-формат

### Fine-tuning
```python
from ultralytics import YOLO

model = YOLO('yolov8n.pt')  # базовая предобученная модель
model.train(
    data='ppe_dataset.yaml',
    epochs=100,
    imgsz=640,
    batch=16,
    device='cuda',
    name='ppe_detector_v1'
)
```

### Метрики (целевые)
| Метрика | Цель |
|---------|------|
| mAP@0.5 | ≥ 85% |
| Precision | ≥ 0.88 |
| Recall | ≥ 0.82 |
| Inference latency | < 200 ms |
| Real-time FPS | ≥ 15 fps |

---

## 🐳 DOCKER

```yaml
# docker-compose.yml
version: '3.9'
services:
  db:
    image: postgres:15
    environment:
      POSTGRES_DB: safety_db
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine  # для Django Channels

  backend:
    build: ./backend
    command: daphne -b 0.0.0.0 -p 8000 config.asgi:application
    ports:
      - "8000:8000"
    depends_on:
      - db
      - redis
    environment:
      DATABASE_URL: postgresql://postgres:postgres@db:5432/safety_db
      REDIS_URL: redis://redis:6379

  frontend:
    build: ./frontend
    ports:
      - "3000:80"
    depends_on:
      - backend

volumes:
  postgres_data:
```

---

## 📊 ЧЕКЛИСТ ТРЕБОВАНИЙ НАУЧНОГО РУКОВОДИТЕЛЯ

### Обязательные функциональные требования (HARD FAIL)
- [x] Регистрация пользователя
- [x] Авторизация (login/logout) + JWT
- [x] Роли: `admin` и `safety_officer`
- [x] Контроль доступа к функциям по ролям
- [x] ≥ 5 страниц (реализовано **11 страниц**)
- [x] REST API (реализовано **17+ endpoints**)
- [x] CRUD минимум для 3 сущностей (cameras, violations, users)
- [x] База данных нормализованная (**6 таблиц**)
- [x] Валидация данных (DRF serializers)
- [x] AI-модуль интегрирован (не отдельно — AI→Backend→Frontend по WebSocket)

### Критерии сложности (цель: ≥ 32/40 баллов)

**Функциональная сложность (цель: 4/4)**
- [x] Ветвящиеся сценарии по ролям
- [x] AI-интеграция в бизнес-логику
- [x] Real-time события через WebSocket
- [x] Аналитика и отчёты

**Архитектурная сложность (цель: 3/3)**
- [x] Controller → Service → Data слои
- [x] Обработка ошибок (try/catch + DRF exceptions)
- [x] Асинхронность (Django Channels + async consumers)

**Связность компонентов (цель: 3/3)**
- [x] Backend ↔ Frontend (REST API + WebSocket)
- [x] Backend ↔ AI (PPEDetector вызывается из Django)
- [x] AI ↔ Data (детекции сохраняются в PostgreSQL)

**Масштаб проекта (нужно 2 из 3)**
- [x] ≥ 15 API endpoints (**17+**)
- [x] ≥ 6 таблиц БД (**6**)
- [x] ≥ 10 экранов UI (**11**)

### Обязательные страницы (нужно 7 из 12)
- [x] Регистрация
- [x] Авторизация
- [x] Dashboard
- [x] Управление пользователями (Admin)
- [x] Загрузка / управление камерами
- [x] Просмотр данных (список нарушений)
- [x] Аналитика
- [x] AI результаты (Live мониторинг + детали нарушений)
- [x] История запросов (история нарушений с фильтрами)
- [x] Админ-панель (камеры + пользователи)
- [x] Настройки
- [x] Экспорт отчётов (PDF / CSV)

---

## 🎯 ПОРЯДОК РЕАЛИЗАЦИИ (для агента)

### Этап 1 — Backend Foundation
1. Настройка Django проекта + PostgreSQL + Docker
2. Модели (все 6 таблиц) + миграции
3. Аутентификация: JWT (djangorestframework-simplejwt)
4. RBAC permissions

### Этап 2 — Backend API
5. ViewSets для всех сущностей (cameras, violations, users, reports)
6. Сериализаторы с валидацией
7. Фильтры (django-filter)
8. Настройка Django Channels + Redis
9. WebSocket Consumer для live-нарушений

### Этап 3 — AI Integration
10. Интеграция YOLOv8 в Django (apps/ai_engine)
11. Фоновый воркер для обработки RTSP-потоков
12. Автоматический broadcast нарушений в WebSocket

### Этап 4 — Frontend Foundation
13. Создание React проекта + роутинг
14. AuthContext + PrivateRoute
15. Axios с JWT interceptors
16. Layout: Sidebar + Navbar

### Этап 5 — Frontend Pages
17. Login / Register
18. Dashboard (карточки + графики Chart.js)
19. LiveMonitor (WebSocket + камеры)
20. Violations list + detail
21. Analytics (несколько чартов)
22. Reports (генерация + скачивание)
23. Cameras management (Admin)
24. User management (Admin)
25. Settings

### Этап 6 — UI/UX Polish
26. Loading states на всех страницах
27. Error states с retry
28. Empty states
29. Toast-уведомления (новые нарушения)
30. Responsive дизайн

### Этап 7 — QA & Deploy
31. Тестирование API (Postman / pytest)
32. Сборка Docker Compose
33. README + Architecture Diagram
34. Финальный деплой

---

## 📦 ЗАВИСИМОСТИ

### Backend (requirements.txt)
```
django>=4.2
djangorestframework>=3.14
djangorestframework-simplejwt
django-channels
channels-redis
django-cors-headers
django-filter
psycopg2-binary
ultralytics          # YOLOv8
opencv-python-headless
torch torchvision
Pillow
reportlab            # PDF генерация
```

### Frontend (package.json)
```json
{
  "dependencies": {
    "react": "^18",
    "react-router-dom": "^6",
    "axios": "^1",
    "chart.js": "^4",
    "react-chartjs-2": "^5",
    "recharts": "^2",
    "react-hot-toast": "^2",
    "tailwindcss": "^3"
  }
}
```

---

## 📝 ЧТО НУЖНО ПОДГОТОВИТЬ К ПРОСЛУШИВАНИЮ

1. **Презентация** (уже готова — Diploma_Presentation.pptx, 13 слайдов ✅)
2. **GitHub репозиторий** — с рабочим кодом, README, архитектурной схемой
3. **Архитектурная диаграмма** — Data → AI → Backend → Frontend
4. **Демо системы** — живой запуск или запись
5. **Технический английский** — краткое устное объяснение проекта (2–3 минуты)
6. **Все участники** должны уметь отвечать на вопросы по всем частям

---

*Создано на основе: Процедура_прослушивания_у_Азамата_Серека.pdf + Diploma_Presentation.pptx*

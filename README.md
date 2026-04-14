# Intelligent Industrial Safety Compliance System
## Automated PPE Detection Using Computer Vision

> **Diploma Project** | School of IT & Engineering | 6B06101 Information Systems
> **Student:** Napylov Ivan | **Supervisor:** Azamat Serek

---

## Overview

A real-time industrial safety monitoring system that automatically detects PPE (Personal Protective Equipment) violations using computer vision. The system monitors workers for compliance with safety equipment requirements (helmets, vests, goggles, gloves, boots, masks) and instantly notifies safety officers.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         FRONTEND (React)                     │
│  Dashboard │ LiveMonitor │ Violations │ Analytics │ Reports  │
│  Cameras   │ UserMgmt   │ Settings   │           │          │
└─────────────────────┬───────────────────────────────────────┘
                      │ REST API + WebSocket
┌─────────────────────▼───────────────────────────────────────┐
│                      BACKEND (Django)                        │
│  Users API │ Cameras API │ Violations API │ Reports API     │
│  Notifications │ WebSocket Consumer (Django Channels)        │
└──────────┬──────────────────────────┬────────────────────────┘
           │                          │
    ┌──────▼──────┐          ┌────────▼────────┐
    │ PostgreSQL  │          │   AI Engine      │
    │  (6 tables) │          │   (YOLOv8)       │
    └─────────────┘          │  PPEDetector     │
                             └─────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| AI/CV | YOLOv8 + Python + PyTorch + OpenCV |
| Backend | Django 4.2 + DRF + Django Channels + PostgreSQL |
| Frontend | React 18 + Chart.js + Tailwind CSS + WebSocket |
| Auth | JWT (djangorestframework-simplejwt) + RBAC |
| Real-time | WebSocket (Django Channels + Redis) |
| Infrastructure | Docker + Docker Compose |

## Quick Start

### Prerequisites
- Docker & Docker Compose installed

### Run with Docker
```bash
# Clone the repository
git clone <repo-url>
cd Diploma

# Start all services
docker-compose up --build

# Access the application
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000/api/
# Django Admin: http://localhost:8000/admin/
```

### Default Credentials
| Role | Username | Password |
|------|----------|---------|
| Admin | `admin` | `admin123` |
| Safety Officer | `officer` | `officer123` |

## Features

### Core Functionality
- **Real-time PPE Detection** — YOLOv8-based detection of 6 PPE categories
- **Live Monitoring** — WebSocket-powered live violation feed
- **Instant Notifications** — Real-time alerts for all safety personnel
- **Analytics Dashboard** — Charts and statistics for violation trends
- **Report Generation** — PDF and CSV report export

### PPE Categories Detected
- Helmet / No-Helmet
- Safety Vest / No-Vest
- Goggles, Gloves, Safety Boots, Face Mask

### User Roles (RBAC)
| Feature | Admin | Safety Officer |
|---------|-------|----------------|
| User Management | ✅ | ❌ |
| Camera Management | ✅ | View only |
| Start/Stop Detection | ✅ | ❌ |
| View Violations | ✅ | ✅ |
| Review Violations | ✅ | ✅ |
| Generate Reports | ✅ | ✅ |
| Analytics | ✅ | ✅ |
| System Settings | ✅ | ❌ |

## API Endpoints

### Authentication (`/api/auth/`)
- `POST /api/auth/register/` — Register
- `POST /api/auth/login/` — Login (returns JWT)
- `POST /api/auth/logout/` — Logout
- `POST /api/auth/token/refresh/` — Refresh token
- `GET /api/auth/me/` — Current user profile

### Cameras (`/api/cameras/`)
- Full CRUD + `POST /api/cameras/{id}/start/` / `stop/`

### Violations (`/api/violations/`)
- List with filters (date, type, zone, camera, status)
- `PATCH /api/violations/{id}/review/` — Mark as reviewed
- `GET /api/violations/stats/` — Statistics

### Other
- `/api/users/` — User management (Admin)
- `/api/notifications/` — Notifications
- `/api/reports/` — Report generation & download

### WebSocket
- `ws://localhost:8000/ws/violations/?token=<JWT>` — Live violation stream

## Database Schema

```
users          → CustomUser with roles (admin, safety_officer)
cameras        → RTSP camera configurations
violations     → Detected PPE violations with snapshots
notifications  → Per-user violation notifications
reports        → Generated PDF/CSV reports
detection_sessions → AI processing session logs
```

## Project Structure

```
Diploma/
├── backend/              # Django project
│   ├── config/          # Settings, URLs, ASGI
│   ├── apps/
│   │   ├── users/       # Auth + user management
│   │   ├── cameras/     # Camera CRUD + detection control
│   │   ├── violations/  # Violation tracking + stats
│   │   ├── notifications/ # Real-time notifications
│   │   ├── reports/     # PDF/CSV generation
│   │   └── ai_engine/   # YOLOv8 + WebSocket consumer
│   ├── media/           # Uploaded files
│   └── weights/         # YOLOv8 model weights
├── frontend/            # React application
│   └── src/
│       ├── pages/       # 11 application pages
│       ├── components/  # Reusable UI components
│       ├── api/         # API client modules
│       ├── hooks/       # Custom React hooks
│       └── context/     # Auth context
└── docker-compose.yml   # Multi-service orchestration
```

## AI Model

The system uses YOLOv8 for PPE detection. If no model file is present at `backend/weights/ppe_yolov8.pt`, the system operates in **mock mode** (simulating detections for demo purposes).

### Target Metrics
| Metric | Target |
|--------|--------|
| mAP@0.5 | ≥ 85% |
| Precision | ≥ 0.88 |
| Recall | ≥ 0.82 |
| Inference | < 200ms |
| FPS | ≥ 15 fps |

### Adding a Real Model
```bash
# Place your trained YOLOv8 weights in:
backend/weights/ppe_yolov8.pt
```

## Development Setup (with uv)

The project uses [uv](https://docs.astral.sh/uv/) for Python dependency management.

### Backend
```bash
cd backend

# Install dependencies (uv creates .venv automatically)
uv sync

# Run database migrations
uv run python manage.py migrate

# Create superuser
uv run python manage.py createsuperuser

# Start development server (HTTP only, no WebSocket)
uv run python manage.py runserver

# Or start with Daphne (HTTP + WebSocket)
uv run daphne -b 0.0.0.0 -p 8000 config.asgi:application
```

You'll need a running PostgreSQL and Redis for local dev. Override defaults via env vars or a `.env` file:
```env
DB_HOST=localhost
REDIS_HOST=localhost
DEBUG=True
```

### Frontend
```bash
cd frontend
npm install --legacy-peer-deps
REACT_APP_API_URL=http://localhost:8000/api npm start
```

### Adding a dev tool
```bash
# Add to dev dependencies
uv add --dev black ruff pytest-django
```

---

*Diploma project for Azamat Serek, School of IT & Engineering, 6B06101 Information Systems*

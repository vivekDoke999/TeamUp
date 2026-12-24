# TeamUp

**A Full-Stack Project and Task Management Platform**

[![Live Demo](https://img.shields.io/badge/Live-Demo-brightgreen?style=for-the-badge)](https://team-up-navy.vercel.app)

TeamUp is a project and task management platform designed to help teams organize projects, manage tasks, collaborate with members, and track their progress in one place.

The project focuses on building a secure, maintainable, and responsive application with workspace-based collaboration and role-based access control.

## 🚀 Live Demo

**Try TeamUp:** https://team-up-navy.vercel.app

**GitHub Repository:** https://github.com/vivekDoke999/TeamUp

## Features

- **User Authentication:** JWT-based user authentication.
- **Workspace Management:** Organize collaboration within workspaces.
- **Project Management:** Create and manage projects.
- **Task Management:** Create, assign, update, and track tasks.
- **Role-Based Access Control:** Manage member permissions.
- **Team Invitations:** Invite users to collaborate on projects.
- **Activity Logging:** Track project-related activities.
- **Notifications:** Stay updated on notifications and invitations.
- **Dashboard:** View project and task information in one place.
- **Responsive UI:** Interface designed for desktop and mobile screens.

## Tech Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| FastAPI | REST API development |
| PostgreSQL | Relational database |
| SQLAlchemy | Object-relational mapping |
| Alembic | Database migrations |
| Pydantic | Data validation |
| JWT | Authentication |
| Next.js | Frontend framework |
| React | User interface |
| TypeScript | Type-safe frontend development |
| Tailwind CSS | UI styling |
| Axios | API communication |
| Git & GitHub | Version control |

## Project Structure

```text
TeamUp/
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   └── lib/
│   ├── package.json
│   └── ...
├── migrations/
│   └── versions/
├── routers/
│   ├── projects.py
│   ├── tasks.py
│   └── users.py
├── tests/
├── crud.py
├── database.py
├── main.py
├── models.py
├── password.py
├── requirements.txt
├── schemas.py
└── security.py
```

## Local Development Setup

### Prerequisites

- Python
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/vivekDoke999/TeamUp.git
cd TeamUp
```

### 2. Backend Setup

Create and activate a virtual environment:

**Windows PowerShell:**

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

Install backend dependencies:

```powershell
pip install -r requirements.txt
```

Configure the required environment variables for your local PostgreSQL database and application secrets. Keep credentials private.

Apply database migrations:

```powershell
python -m alembic upgrade head
```

Start the backend:

```powershell
python -m uvicorn main:app --reload
```

Backend API: http://127.0.0.1:8000

API Documentation: http://127.0.0.1:8000/docs

### 3. Frontend Setup

Open another terminal:

```powershell
cd frontend
npm install
```

Configure the frontend API URL in `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Start the frontend development server:

```powershell
npm run dev
```

Frontend: http://localhost:3000

## Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** PostgreSQL (Neon)

## Project Status

TeamUp is an actively developed full-stack project.

The core application includes authentication, project and task management, team collaboration, notifications, and workspace-level access control.

Further improvements and features are being developed.

## Author

**Vivek**

B.Tech in Computer Science and Engineering

[GitHub Profile](https://github.com/vivekDoke999)

# TeamUp

**A Project and Task Management Backend built with FastAPI and PostgreSQL.**

TeamUp is a backend application designed to help users organize projects, manage tasks, and collaborate through project memberships and role-based access control.

The project focuses on building a structured, secure, and maintainable REST API using modern Python backend technologies.

## Features

- **User Authentication:** JWT-based authentication.
- **Password Security:** Secure password hashing.
- **Project Management:** Create and manage projects.
- **Task Management:** Create and manage tasks within projects.
- **Project Membership:** Add users to projects.
- **Role-Based Access Control:** Manage project member permissions and roles.
- **Activity Logging:** Track project-related activities.
- **Database Migrations:** Manage database schema changes using Alembic.

## Tech Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| FastAPI | REST API development |
| PostgreSQL | Relational database |
| SQLAlchemy | Object-relational mapping (ORM) |
| Alembic | Database migrations |
| Pydantic | Data validation |
| JWT | Authentication |
| Git & GitHub | Version control |

## Project Structure

```text
TeamUp/
├── migrations/
│   └── versions/
├── routers/
│   ├── projects.py
│   ├── tasks.py
│   └── users.py
├── .gitignore
├── alembic.ini
├── crud.py
├── database.py
├── main.py
├── models.py
├── password.py
├── requirements.txt
├── schemas.py
└── security.py
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/vivekDoke999/TeamUp.git
cd TeamUp
```

### 2. Create a Virtual Environment

```bash
python -m venv venv
```

### 3. Activate the Virtual Environment

For Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

### 4. Install Dependencies

```bash
pip install -r requirements.txt
```

### 5. Configure the Database

- Install PostgreSQL.
- Create a database named `teamup`.
- Configure the database connection in `database.py`.
- Keep database credentials and JWT secrets private.

### 6. Apply Database Migrations

```bash
alembic upgrade head
```

### 7. Start the Application

```bash
python -m uvicorn main:app --reload
```

## API Documentation

Once the application is running, access the interactive API documentation:

- **Swagger UI:** http://127.0.0.1:8000/docs
- **ReDoc:** http://127.0.0.1:8000/redoc

## Project Status

Backend development is currently in progress.

Planned improvements include:
- Completing backend functionality.
- Building a frontend application.
- Deploying the application to a production environment.

## Author

**Vivek**

B.Tech in Computer Science and Engineering

[GitHub Profile](https://github.com/vivekDoke999)
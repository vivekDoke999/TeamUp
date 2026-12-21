
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from rate_limiter import limiter

from routers.tasks import router as tasks_router
from routers.projects import router as projects_router
from routers.users import router as users_router
from routers.activity import router as activity_router
from routers.notifications import router as notifications_router


app = FastAPI(
    title="TeamUp API",
    description="Multi-tenant Project and Task Management API",
    version="1.0.0"
)


# CORS CONFIGURATION
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://team-up-navy.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


# RATE LIMITER CONFIGURATION
app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler
)


# ROUTERS
app.include_router(
    projects_router,
    prefix="/projects",
    tags=["Projects"]
)

app.include_router(
    users_router,
    prefix="/users",
    tags=["Users"]
)

app.include_router(
    tasks_router,
    prefix="/tasks",
    tags=["Tasks"]
)

app.include_router(
    activity_router,
    prefix="/activities",
    tags=["Activity Logs"]
)

app.include_router(
    notifications_router,
    prefix="/notifications",
    tags=["Notifications"]
)


# HOME
@app.get("/")
def home():
    return {"message": "TeamUp API is running"}


# HEALTH CHECK
@app.get("/health")
def health_check():
    return {"status": "ok"}

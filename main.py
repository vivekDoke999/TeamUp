
from fastapi import FastAPI

from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from rate_limiter import limiter

from routers.tasks import router as tasks_router
from routers.projects import router as projects_router
from routers.users import router as users_router
from routers.activity import router as activity_router
from routers.notifications import router as notifications_router


app = FastAPI()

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


@app.get("/")
def home():
    return {"message": "TeamUp API is running"}


@app.get("/health")
def health_check():
    return {"status": "ok"}

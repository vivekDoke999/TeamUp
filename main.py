
from fastapi import FastAPI
from routers.tasks import router as tasks_router
from routers.projects import router as projects_router
from routers.users import router as users_router

app = FastAPI()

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


@app.get("/")
def home():
    return {"message": "TeamUp API is running"}

app.include_router(
    tasks_router,
    prefix="/tasks",
    tags=["Tasks"]
)
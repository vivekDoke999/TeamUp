
from pydantic import BaseModel, Field
from typing import Optional


class ProjectCreate(BaseModel):
    project_name: str = Field(min_length=3)
    project_description: str = Field(min_length=3)
    project_status: str = Field(min_length=3)


class ProjectUpdate(BaseModel):
    project_name: Optional[str] = Field(default=None, min_length=3)
    project_description: Optional[str] = Field(default=None, min_length=3)
    project_status: Optional[str] = Field(default=None, min_length=3)

from pydantic import BaseModel, EmailStr


class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    email: EmailStr

    class Config:
        from_attributes = True

class UserLogin(BaseModel):
    username: str
    password: str


class ProjectMemberCreate(BaseModel):
    username: str


class ProjectMemberResponse(BaseModel):
    id: int
    project_id: int
    user_id: int
    role: str
    status: str

    class Config:
        from_attributes = True


class ProjectMemberRoleUpdate(BaseModel):
    role: str


class TaskCreate(BaseModel):
    title: str
    description: str | None = None
    priority: str = "medium"


class TaskUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    status: str | None = None
    priority: str | None = None
    assigned_to: int | None = None


class TaskResponse(BaseModel):
    id: int
    title: str
    description: str | None
    status: str
    priority: str
    project_id: int
    assigned_to: int | None

    class Config:
        from_attributes = True
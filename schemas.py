
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional
from datetime import datetime


# Project Schemas
class ProjectCreate(BaseModel):
    project_name: str = Field(min_length=3)
    project_description: str = Field(min_length=3)
    project_status: str = Field(min_length=3)


class ProjectUpdate(BaseModel):
    project_name: Optional[str] = Field(default=None, min_length=3)
    project_description: Optional[str] = Field(default=None, min_length=3)
    project_status: Optional[str] = Field(default=None, min_length=3)


# User Schemas
class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=30)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserResponse(BaseModel):
    id: int
    username: str
    email: EmailStr

    model_config = ConfigDict(from_attributes=True)


class UserLogin(BaseModel):
    username: str = Field(min_length=3, max_length=30)
    password: str = Field(min_length=1, max_length=128)


# Project Member Schemas
class ProjectMemberCreate(BaseModel):
    username: str


class ProjectMemberResponse(BaseModel):
    id: int
    project_id: int
    user_id: int
    role: str
    status: str

    model_config = ConfigDict(from_attributes=True)


class ProjectMemberRoleUpdate(BaseModel):
    role: str


# Task Schemas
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

    model_config = ConfigDict(from_attributes=True)


# Activity Log Schema
class ActivityLogResponse(BaseModel):
    id: int
    action: str
    description: str
    user_id: int
    project_id: int
    task_id: int | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Notification Schema
class NotificationResponse(BaseModel):
    id: int
    user_id: int
    project_id: int
    task_id: int | None
    message: str
    is_read: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

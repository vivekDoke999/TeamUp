
from pydantic import (
    BaseModel,
    Field,
    ConfigDict,
    EmailStr,
    BeforeValidator,
)
from typing import Optional, Annotated, Literal
from datetime import datetime, date


# ==================================================
# REUSABLE VALIDATION
# ==================================================

def clean_project_text(value: object) -> object:
    if isinstance(value, str):
        return value.strip()
    return value


# Project and Task Text Validation
ProjectText = Annotated[
    str,
    BeforeValidator(clean_project_text),
    Field(min_length=3),
]


# Username Validation
Username = Annotated[
    str,
    BeforeValidator(clean_project_text),
    Field(
        min_length=3,
        max_length=30,
        pattern=r"^[a-zA-Z0-9_]+$",
    ),
]


# ==================================================
# ENUM / LITERAL VALIDATION
# ==================================================

# Task Priority
Priority = Literal["low", "medium", "high"]

# Task Status
TaskStatus = Literal["todo", "in_progress", "completed"]

# Project Member Role
MemberRole = Literal["admin", "member"]


# ==================================================
# PROJECT SCHEMAS
# ==================================================

class ProjectCreate(BaseModel):
    project_name: ProjectText
    project_description: ProjectText
    project_status: ProjectText


class ProjectUpdate(BaseModel):
    project_name: Optional[ProjectText] = None
    project_description: Optional[ProjectText] = None
    project_status: Optional[ProjectText] = None


# ==================================================
# USER SCHEMAS
# ==================================================

class UserCreate(BaseModel):
    username: Username
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserResponse(BaseModel):
    id: int
    username: str
    email: EmailStr

    model_config = ConfigDict(from_attributes=True)


class UserLogin(BaseModel):
    username: Username
    password: str = Field(min_length=1, max_length=128)


class UserUpdate(BaseModel):
    username: Username | None = None
    email: EmailStr | None = None


class ChangePassword(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# ==================================================
# PROJECT MEMBER SCHEMAS
# ==================================================

class ProjectMemberCreate(BaseModel):
    username: Username


class ProjectMemberResponse(BaseModel):
    id: int
    project_id: int
    user_id: int
    username: str
    role: str
    status: str

    model_config = ConfigDict(from_attributes=True)


class ProjectMemberBasicResponse(BaseModel):
    id: int
    project_id: int
    user_id: int
    role: str
    status: str

    model_config = ConfigDict(from_attributes=True)


class ProjectMemberRoleUpdate(BaseModel):
    role: MemberRole


# ==================================================
# TASK SCHEMAS
# ==================================================

class TaskCreate(BaseModel):
    title: ProjectText
    description: ProjectText | None = None
    priority: Priority = "medium"
    due_date: date | None = None


class TaskUpdate(BaseModel):
    title: ProjectText | None = None
    description: ProjectText | None = None
    status: TaskStatus | None = None
    priority: Priority | None = None
    assigned_to: int | None = None
    due_date: date | None = None


class TaskResponse(BaseModel):
    id: int
    title: str
    description: str | None
    status: str
    priority: str
    project_id: int
    assigned_to: int | None
    due_date: date | None

    model_config = ConfigDict(from_attributes=True)


# ==================================================
# ACTIVITY LOG SCHEMA
# ==================================================

class ActivityLogResponse(BaseModel):
    id: int
    action: str
    description: str
    user_id: int
    project_id: int
    task_id: int | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==================================================
# NOTIFICATION SCHEMA
# ==================================================

class NotificationResponse(BaseModel):
    id: int
    user_id: int
    project_id: int
    task_id: int | None
    message: str
    is_read: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)



# from fastapi import FastAPI, HTTPException, Depends
# from sqlalchemy.orm import Session

# from database import get_db
# from models import Projects
# from schemas import ProjectCreate, ProjectUpdate



# ## temporary storage i make
# # projects_db = {
# #     1: {
# #         "project_name": "College Website",
# #         "project_description": "Official college website",
# #         "project_status": "Pending"
# #     }
# # }



# app = FastAPI()

# @app.get("/")
# def home():
#     return {
#         "msg": "Welcome to TeamUp!",
#         "status": "Running"
#     }

# @app.get("/team")
# def project_info():
#     pj = "TeamUp"
#     py = "Backend"
#     mb = 5
#     return {
#         "project name": pj,
#         "project type": py,
#         "no of team members": mb,
#         "status": "running "
#     }

# @app.get("/about")
# def about():
#     project = {
#         "project_name": "TeamUp",
#         "project_type": "Team Collaboration",
#         "technology": "Python + FastAPI",
#         "version": 1.0
#     }
#     return project

# @app.get("/health")
# def health():
#     health = {
#         "Application status": "Healthy",
#         "Server": "Running"
#     }
#     return health


# ## WE ARE creating a new project id using max project_db,key ()...................


# @app.post("/projects", status_code=201)
# def create_project(
#     project: ProjectCreate,
#     db: Session = Depends(get_db)
# ):
#     db_project = Projects(
#         project_name=project.project_name,
#         project_description=project.project_description,
#         project_status=project.project_status
#     )

#     db.add(db_project)
#     db.commit()
#     db.refresh(db_project)

#     return {
#         "msg": "Project created successfully",
#         "project_id": db_project.id
#     }
# ## to show all projects which are in db..........................................

# # GET ALL PROJECTS
# @app.get("/projects")
# def all_projects(db: Session = Depends(get_db)):
#     return db.query(Projects).all()


# # GET PROJECT BY ID
# @app.get("/projects/{project_id}")
# def get_project(
#     project_id: int,
#     db: Session = Depends(get_db)
# ):
#     project = db.query(Projects).filter(
#         Projects.id == project_id
#     ).first()

#     if project is None:
#         raise HTTPException(status_code=404, detail="Project not found")

#     return project


# # UPDATE ENTIRE PROJECT
# @app.put("/projects/{project_id}")
# def update_project(
#     project_id: int,
#     project: ProjectCreate,
#     db: Session = Depends(get_db)
# ):
#     db_project = db.query(Projects).filter(
#         Projects.id == project_id
#     ).first()

#     if db_project is None:
#         raise HTTPException(status_code=404, detail="Project not found")

#     db_project.project_name = project.project_name
#     db_project.project_description = project.project_description
#     db_project.project_status = project.project_status

#     db.commit()
#     db.refresh(db_project)

#     return {
#         "msg": "Project updated successfully",
#         "project_id": db_project.id
#     }


# # PARTIALLY UPDATE PROJECT
# @app.patch("/projects/{project_id}")
# def update_project_partial(
#     project_id: int,
#     project: ProjectUpdate,
#     db: Session = Depends(get_db)
# ):
#     db_project = db.query(Projects).filter(
#         Projects.id == project_id
#     ).first()

#     if db_project is None:
#         raise HTTPException(status_code=404, detail="Project not found")

#     update_data = project.model_dump(exclude_unset=True)

#     if not update_data:
#         raise HTTPException(status_code=400, detail="No fields provided")

#     if any(value is None for value in update_data.values()):
#         raise HTTPException(status_code=422, detail="Fields cannot be null")

#     for key, value in update_data.items():
#         setattr(db_project, key, value)

#     db.commit()
#     db.refresh(db_project)

#     return {
#         "msg": "Project updated successfully",
#         "project_id": db_project.id
#     }


# # DELETE PROJECT
# @app.delete("/projects/{project_id}")
# def delete_project(
#     project_id: int,
#     db: Session = Depends(get_db)
# ):
#     db_project = db.query(Projects).filter(
#         Projects.id == project_id
#     ).first()

#     if db_project is None:
#         raise HTTPException(status_code=404, detail="Project not found")

#     db.delete(db_project)
#     db.commit()

#     return {
#         "msg": "Project deleted successfully",
#         "project_id": project_id
#     }




from sqlalchemy.orm import Session
from sqlalchemy import or_

from models import (
    Projects,
    User,
    ProjectMember,
    Task,
    ActivityLog,
    Notification
)

from schemas import (
    ProjectCreate,
    ProjectUpdate,
    UserCreate,
    UserUpdate,
    TaskCreate,
    TaskUpdate
)

from password import hash_password


# CREATE PROJECT
def create_project(db: Session, project: ProjectCreate, user_id: int):
    db_project = Projects(
        project_name=project.project_name,
        project_description=project.project_description,
        project_status=project.project_status,
        user_id=user_id
    )

    db.add(db_project)
    db.commit()
    db.refresh(db_project)

    return db_project


# READ ALL PROJECTS
def get_all_projects(db: Session, user_id: int):
    member_projects = db.query(
        ProjectMember.project_id
    ).filter(
        ProjectMember.user_id == user_id,
        ProjectMember.status == "accepted"
    )

    return db.query(Projects).filter(
        or_(
            Projects.user_id == user_id,
            Projects.id.in_(member_projects)
        )
    ).all()


# GET PROJECT SUMMARIES
def get_project_summaries(db: Session, user_id: int):
    projects = get_all_projects(db, user_id)

    summaries = []

    for project in projects:
        tasks = db.query(Task).filter(
            Task.project_id == project.id
        ).all()

        total_tasks = len(tasks)

        completed_tasks = sum(
            1 for task in tasks
            if task.status == "completed"
        )

        progress = (
            round(completed_tasks / total_tasks * 100)
            if total_tasks else 0
        )

        members = db.query(
            ProjectMember,
            User.username
        ).join(
            User,
            ProjectMember.user_id == User.id
        ).filter(
            ProjectMember.project_id == project.id,
            ProjectMember.status == "accepted"
        ).all()

        latest_activity = db.query(ActivityLog).filter(
            ActivityLog.project_id == project.id
        ).order_by(
            ActivityLog.created_at.desc()
        ).first()

        summaries.append({
            "id": project.id,
            "project_name": project.project_name,
            "project_description": project.project_description,
            "project_status": project.project_status,
            "user_id": project.user_id,
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "progress": progress,
            "members": [
                {
                    "user_id": member.user_id,
                    "username": username,
                    "role": member.role
                }
                for member, username in members
            ],
            "last_activity": (
                latest_activity.created_at
                if latest_activity else None
            )
        })

    return summaries


# READ PROJECT BY ID
def get_project_by_id(db: Session, project_id: int):
    return db.query(Projects).filter(
        Projects.id == project_id
    ).first()


# UPDATE PROJECT
def update_project(
    db: Session,
    project_id: int,
    project: ProjectCreate
):
    db_project = get_project_by_id(db, project_id)

    if db_project is None:
        return None

    db_project.project_name = project.project_name
    db_project.project_description = project.project_description
    db_project.project_status = project.project_status

    db.commit()
    db.refresh(db_project)

    return db_project


# PARTIAL UPDATE PROJECT
def update_project_partial(
    db: Session,
    project_id: int,
    project: ProjectUpdate
):
    db_project = get_project_by_id(db, project_id)

    if db_project is None:
        return None

    update_data = project.model_dump(exclude_unset=True)

    if not update_data:
        return {}

    if any(value is None for value in update_data.values()):
        return None

    for key, value in update_data.items():
        setattr(db_project, key, value)

    db.commit()
    db.refresh(db_project)

    return db_project


# DELETE PROJECT
def delete_project(db: Session, project_id: int):
    db_project = get_project_by_id(db, project_id)

    if db_project is None:
        return False

    try:
        db.query(Notification).filter(
            Notification.project_id == project_id
        ).delete(synchronize_session=False)

        db.query(ActivityLog).filter(
            ActivityLog.project_id == project_id
        ).delete(synchronize_session=False)

        db.query(ProjectMember).filter(
            ProjectMember.project_id == project_id
        ).delete(synchronize_session=False)

        db.query(Task).filter(
            Task.project_id == project_id
        ).delete(synchronize_session=False)

        db.delete(db_project)
        db.commit()

        return True

    except Exception:
        db.rollback()
        raise


# USER REGISTRATION
def create_user(db: Session, user: UserCreate):
    hashed_password = hash_password(user.password)

    db_user = User(
        username=user.username,
        email=user.email,
        password=hashed_password
    )

    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    return db_user


# GET USER BY USERNAME
def get_user_by_username(db: Session, username: str):
    return db.query(User).filter(
        User.username == username
    ).first()


# GET USER BY ID
def get_user_by_id(db: Session, user_id: int):
    return db.query(User).filter(
        User.id == user_id
    ).first()


# UPDATE USER PROFILE
def update_user_profile(
    db: Session,
    db_user: User,
    update_data: dict
):
    for key, value in update_data.items():
        setattr(db_user, key, value)

    db.commit()
    db.refresh(db_user)

    return db_user


# CHANGE USER PASSWORD
def update_user_password(
    db: Session,
    db_user: User,
    new_password: str
):
    db_user.password = hash_password(new_password)

    db.commit()
    db.refresh(db_user)

    return db_user


# CHECK PROJECT MEMBERSHIP
def get_project_member(db: Session, project_id: int, user_id: int):
    return db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == user_id
    ).first()


# CREATE OR REACTIVATE PROJECT INVITATION
def create_project_invitation(
    db: Session,
    project_id: int,
    user_id: int
):
    existing_member = get_project_member(
        db, project_id, user_id
    )

    if existing_member is not None:

        if existing_member.status != "rejected":
            raise ValueError(
                "User already invited or a member"
            )

        # Reactivate previously rejected invitation
        existing_member.status = "pending"
        existing_member.role = "member"

        db.commit()
        db.refresh(existing_member)

        return existing_member

    db_member = ProjectMember(
        project_id=project_id,
        user_id=user_id,
        role="member",
        status="pending"
    )

    db.add(db_member)
    db.commit()
    db.refresh(db_member)

    return db_member


# GET ALL PROJECT MEMBERS
def get_project_members(db: Session, project_id: int):
    return db.query(
        ProjectMember,
        User.username
    ).join(
        User,
        ProjectMember.user_id == User.id
    ).filter(
        ProjectMember.project_id == project_id
    ).all()


# UPDATE PROJECT INVITATION STATUS
def update_project_member_status(
    db: Session,
    db_member: ProjectMember,
    status: str
):
    allowed_statuses = ["accepted", "rejected"]

    if status not in allowed_statuses:
        raise ValueError("Invalid invitation status")

    if db_member.status != "pending":
        raise ValueError("Only pending invitations can be updated")

    db_member.status = status

    db.commit()
    db.refresh(db_member)

    return db_member


# GET PENDING INVITATIONS FOR A USER
def get_user_invitations(db: Session, user_id: int):
    return db.query(ProjectMember).filter(
        ProjectMember.user_id == user_id,
        ProjectMember.status == "pending"
    ).all()


# REMOVE PROJECT MEMBER
def remove_project_member(db: Session, db_member: ProjectMember):
    db.delete(db_member)
    db.commit()

    return True


# UPDATE PROJECT MEMBER ROLE
def update_project_member_role(
    db: Session,
    db_member: ProjectMember,
    role: str
):
    db_member.role = role

    db.commit()
    db.refresh(db_member)

    return db_member


# CREATE TASK
def create_task(db: Session, task: TaskCreate, project_id: int):
    db_task = Task(
        title=task.title,
        description=task.description,
        priority=task.priority,
        project_id=project_id,
        assigned_to=None,
        due_date=task.due_date
    )

    db.add(db_task)
    db.commit()
    db.refresh(db_task)

    return db_task


# GET ALL TASKS OF A PROJECT
def get_project_tasks(db: Session, project_id: int):
    return db.query(Task).filter(
        Task.project_id == project_id
    ).all()


# GET TASK BY ID
def get_task_by_id(db: Session, task_id: int):
    return db.query(Task).filter(
        Task.id == task_id
    ).first()


# UPDATE TASK
def update_task(db: Session, db_task: Task, task_data: dict):
    for key, value in task_data.items():
        setattr(db_task, key, value)

    db.commit()
    db.refresh(db_task)

    return db_task


# DELETE TASK
def delete_task(db: Session, db_task: Task):
    db.delete(db_task)
    db.commit()

    return True


# CREATE ACTIVITY LOG
def create_activity_log(
    db: Session,
    action: str,
    description: str,
    user_id: int,
    project_id: int,
    task_id: int = None
):
    db_activity = ActivityLog(
        action=action,
        description=description,
        user_id=user_id,
        project_id=project_id,
        task_id=task_id
    )

    db.add(db_activity)
    db.commit()
    db.refresh(db_activity)

    return db_activity


# GET PROJECT ACTIVITY LOGS
def get_project_activity_logs(db: Session, project_id: int):
    return db.query(ActivityLog).filter(
        ActivityLog.project_id == project_id
    ).order_by(
        ActivityLog.created_at.desc()
    ).all()


# CREATE NOTIFICATION
def create_notification(
    db: Session,
    user_id: int,
    project_id: int,
    message: str,
    task_id: int = None
):
    db_notification = Notification(
        user_id=user_id,
        project_id=project_id,
        task_id=task_id,
        message=message
    )

    db.add(db_notification)
    db.commit()
    db.refresh(db_notification)

    return db_notification


# GET USER NOTIFICATIONS
def get_user_notifications(db: Session, user_id: int):
    return db.query(Notification).filter(
        Notification.user_id == user_id
    ).order_by(
        Notification.created_at.desc()
    ).all()


# MARK NOTIFICATION AS READ
def mark_notification_as_read(db: Session, notification):
    notification.is_read = True

    db.commit()
    db.refresh(notification)

    return notification


# DELETE NOTIFICATION
def delete_notification(db: Session, notification):
    db.delete(notification)
    db.commit()

    return True

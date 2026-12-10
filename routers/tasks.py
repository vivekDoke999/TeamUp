
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import crud
from database import get_db
from schemas import TaskCreate, TaskUpdate
from security import get_current_user

router = APIRouter()




# CREATE TASK
@router.post("/{project_id}", status_code=201)
def create_task(
    project_id: int,
    task: TaskCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    if db_project.user_id != current_user.id:
        db_member = crud.get_project_member(
            db, project_id, current_user.id
        )

        if db_member is None or db_member.status != "accepted":
            raise HTTPException(
                status_code=403,
                detail="You don't have access to this project"
            )

    # Create task
    db_task = crud.create_task(db, task, project_id)

    # Create activity log
    crud.create_activity_log(
        db=db,
        action="task_created",
        description=f"Created task: {db_task.title}",
        user_id=current_user.id,
        project_id=project_id,
        task_id=db_task.id
    )

    return db_task



# GET ALL TASKS OF A PROJECT
@router.get("/{project_id}")
def get_project_tasks(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    # Check project access
    if db_project.user_id != current_user.id:
        db_member = crud.get_project_member(
            db, project_id, current_user.id
        )

        if db_member is None or db_member.status != "accepted":
            raise HTTPException(
                status_code=403,
                detail="You don't have access to this project"
            )

    return crud.get_project_tasks(db, project_id)



# GET TASK BY ID

# GET TASK BY ID
@router.get("/{project_id}/{task_id}")
def get_task_by_id(
    project_id: int,
    task_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    if db_project.user_id != current_user.id:
        db_member = crud.get_project_member(
            db, project_id, current_user.id
        )

        if db_member is None or db_member.status != "accepted":
            raise HTTPException(
                status_code=403,
                detail="You don't have access to this project"
            )

    db_task = crud.get_task_by_id(db, task_id)

    if db_task is None or db_task.project_id != project_id:
        raise HTTPException(status_code=404, detail="Task not found")

    return db_task


# UPDATE TASK
@router.patch("/{project_id}/{task_id}")
def update_task(
    project_id: int,
    task_id: int,
    task: TaskUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    if db_project.user_id != current_user.id:
        db_member = crud.get_project_member(
            db, project_id, current_user.id
        )

        if db_member is None or db_member.status != "accepted":
            raise HTTPException(
                status_code=403,
                detail="You don't have access to this project"
            )

    db_task = crud.get_task_by_id(db, task_id)

    if db_task is None or db_task.project_id != project_id:
        raise HTTPException(status_code=404, detail="Task not found")

    update_data = task.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided"
        )

    if "status" in update_data and update_data["status"] not in [
        "todo", "in_progress", "completed"
    ]:
        raise HTTPException(
            status_code=400,
            detail="Invalid task status"
        )

    if "priority" in update_data and update_data["priority"] not in [
        "low", "medium", "high"
    ]:
        raise HTTPException(
            status_code=400,
            detail="Invalid task priority"
        )


    # Validate task assignment
    if "assigned_to" in update_data:
        assigned_user_id = update_data["assigned_to"]

        if assigned_user_id is not None:
            assigned_user = crud.get_user_by_id(
                db, assigned_user_id
            )

            if assigned_user is None:
                raise HTTPException(
                    status_code=404,
                    detail="Assigned user not found"
                )

            if assigned_user_id != db_project.user_id:
                assigned_member = crud.get_project_member(
                    db, project_id, assigned_user_id
                )

                if (
                    assigned_member is None
                    or assigned_member.status != "accepted"
                ):
                    raise HTTPException(
                        status_code=400,
                        detail="User is not an accepted project member"
                    )


    # Update task
    updated_task = crud.update_task(db, db_task, update_data)

    # Record activity
    crud.create_activity_log(
        db=db,
        action="task_updated",
        description=f"Updated task: {updated_task.title}",
        user_id=current_user.id,
        project_id=project_id,
        task_id=updated_task.id
    )

    return updated_task




# DELETE TASK

# DELETE TASK
@router.delete("/{project_id}/{task_id}")
def delete_task(
    project_id: int,
    task_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    if db_project.user_id != current_user.id:
        db_member = crud.get_project_member(
            db, project_id, current_user.id
        )

        if (
            db_member is None
            or db_member.status != "accepted"
            or db_member.role != "admin"
        ):
            raise HTTPException(
                status_code=403,
                detail="Only owner or project admin can delete tasks"
            )

    db_task = crud.get_task_by_id(db, task_id)

    if db_task is None or db_task.project_id != project_id:
        raise HTTPException(status_code=404, detail="Task not found")

    task_title = db_task.title

    crud.delete_task(db, db_task)

    crud.create_activity_log(
        db=db,
        action="task_deleted",
        description=f"Deleted task: {task_title}",
        user_id=current_user.id,
        project_id=project_id
    )

    return {"message": "Task deleted successfully"}

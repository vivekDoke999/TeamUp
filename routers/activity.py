
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import crud
from database import get_db
from security import get_current_user
from schemas import ActivityLogResponse

router = APIRouter()


# GET PROJECT ACTIVITY LOGS
@router.get(
    "/{project_id}",
    response_model=list[ActivityLogResponse]
)
def get_project_activity(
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

    return crud.get_project_activity_logs(db, project_id)

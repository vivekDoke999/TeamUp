
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import crud
from database import get_db
from security import get_current_user
from schemas import NotificationResponse

router = APIRouter()


# GET MY NOTIFICATIONS
@router.get("/me", response_model=list[NotificationResponse])
def get_my_notifications(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return crud.get_user_notifications(db, current_user.id)


# MARK NOTIFICATION AS READ
@router.patch("/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_notification = db.query(crud.Notification).filter(
        crud.Notification.id == notification_id,
        crud.Notification.user_id == current_user.id
    ).first()

    if db_notification is None:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    return crud.mark_notification_as_read(db, db_notification)


# DELETE NOTIFICATION
@router.delete("/{notification_id}")
def remove_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_notification = db.query(crud.Notification).filter(
        crud.Notification.id == notification_id,
        crud.Notification.user_id == current_user.id
    ).first()

    if db_notification is None:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    crud.delete_notification(db, db_notification)

    return {"message": "Notification deleted successfully"}

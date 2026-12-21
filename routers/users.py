
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from schemas import (
    UserCreate,
    UserResponse,
    UserLogin,
    UserUpdate,
    ChangePassword
)
from password import hash_password, verify_password
from database import get_db
from security import create_access_token, get_current_user
from rate_limiter import limiter
from models import User

import crud

router = APIRouter()


# REGISTER USER
@router.post("/register", response_model=UserResponse, status_code=201)
def register_user(
    user: UserCreate,
    db: Session = Depends(get_db)
):
    try:
        db_user = crud.create_user(db, user)
        return db_user

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Username or email already exists"
        )


# LOGIN USER
@router.post("/login")
@limiter.limit("5/minute")
def login_user(
    request: Request,
    user: UserLogin,
    db: Session = Depends(get_db)
):
    db_user = crud.get_user_by_username(db, user.username)

    if db_user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )

    if not verify_password(user.password, db_user.password):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )

    access_token = create_access_token(
        data={"sub": str(db_user.id)}
    )

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


# GET CURRENT USER PROFILE
@router.get("/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user


# UPDATE CURRENT USER PROFILE
@router.patch("/me", response_model=UserResponse)
def update_my_profile(
    user_data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    update_data = user_data.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No profile fields provided"
        )

    if any(value is None for value in update_data.values()):
        raise HTTPException(
            status_code=400,
            detail="Username and email cannot be null"
        )

    if "username" in update_data:
        existing_user = crud.get_user_by_username(
            db,
            update_data["username"]
        )

        if existing_user and existing_user.id != current_user.id:
            raise HTTPException(
                status_code=409,
                detail="Username already exists"
            )

    if "email" in update_data:
        existing_email = db.query(User).filter(
            User.email == update_data["email"],
            User.id != current_user.id
        ).first()

        if existing_email:
            raise HTTPException(
                status_code=409,
                detail="Email already exists"
            )

    try:
        return crud.update_user_profile(
            db,
            current_user,
            update_data
        )

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Username or email already exists"
        )


# CHANGE CURRENT USER PASSWORD
@router.post("/me/change-password")
def change_my_password(
    password_data: ChangePassword,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not verify_password(
        password_data.current_password,
        current_user.password
    ):
        raise HTTPException(
            status_code=400,
            detail="Current password is incorrect"
        )

    if password_data.current_password == password_data.new_password:
        raise HTTPException(
            status_code=400,
            detail="New password must be different from current password"
        )

    try:
        crud.update_user_password(
            db,
            current_user,
            password_data.new_password
        )

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update password"
        )

    return {
        "message": "Password updated successfully"
    }

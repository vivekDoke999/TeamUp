
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from schemas import UserCreate, UserResponse, UserLogin
from password import hash_password, verify_password
from database import get_db
from security import create_access_token, get_current_user
from rate_limiter import limiter

import crud

router = APIRouter()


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


@router.get("/me")
def get_my_profile(
    current_user=Depends(get_current_user)
):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email
    }

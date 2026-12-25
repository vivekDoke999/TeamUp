
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient
from models import User
from password import hash_password
from security import create_access_token
import models
from database import Base, DATABASE_URL, get_db
from main import app


TEST_DATABASE_URL = DATABASE_URL.set(
    database="teamup_test",
    query={"sslmode": "disable"}
)

test_engine = create_engine(TEST_DATABASE_URL)

TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=test_engine
)


@pytest.fixture()

def db_session():
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    db = TestingSessionLocal()

    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
@pytest.fixture()
def auth_client(client, db_session):
    user = User(
        username="testuser",
        email="test@example.com",
        password=hash_password("Test@12345")
    )

    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    token = create_access_token({"sub": str(user.id)})

    client.headers.update({
        "Authorization": f"Bearer {token}"
    })

    return client


@pytest.fixture()
def create_user(db_session):
    def _create_user(username, email, password="Test@12345"):
        user = User(
            username=username,
            email=email,
            password=hash_password(password)
        )

        db_session.add(user)
        db_session.commit()
        db_session.refresh(user)

        token = create_access_token({"sub": str(user.id)})

        user_client = TestClient(app)
        user_client.headers.update({
            "Authorization": f"Bearer {token}"
        })

        return user, user_client

    return _create_user

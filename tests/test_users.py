
from rate_limiter import limiter
from password import verify_password


def test_login_rate_limit(client):
    limiter.reset()

    try:
        for _ in range(5):
            response = client.post(
                "/users/login",
                json={
                    "username": "unknownuser",
                    "password": "WrongPassword123"
                }
            )

            assert response.status_code == 401

        response = client.post(
            "/users/login",
            json={
                "username": "unknownuser",
                "password": "WrongPassword123"
            }
        )

        assert response.status_code == 429

    finally:
        limiter.reset()


# GET PROFILE
def test_get_my_profile(auth_client):
    response = auth_client.get("/users/me")

    assert response.status_code == 200
    assert response.json()["username"] == "testuser"
    assert response.json()["email"] == "test@example.com"
    assert "password" not in response.json()


# UPDATE PROFILE
def test_update_my_profile(auth_client):
    response = auth_client.patch(
        "/users/me",
        json={
            "username": "updateduser",
            "email": "updated@example.com"
        }
    )

    assert response.status_code == 200
    assert response.json()["username"] == "updateduser"
    assert response.json()["email"] == "updated@example.com"


def test_update_profile_username_only(auth_client):
    response = auth_client.patch(
        "/users/me",
        json={"username": "newusername"}
    )

    assert response.status_code == 200
    assert response.json()["username"] == "newusername"
    assert response.json()["email"] == "test@example.com"


def test_update_profile_duplicate_username(auth_client, create_user):
    create_user("anotheruser", "another@example.com")

    response = auth_client.patch(
        "/users/me",
        json={"username": "anotheruser"}
    )

    assert response.status_code == 409


def test_update_profile_duplicate_email(auth_client, create_user):
    create_user("anotheruser", "another@example.com")

    response = auth_client.patch(
        "/users/me",
        json={"email": "another@example.com"}
    )

    assert response.status_code == 409


def test_update_profile_empty_data(auth_client):
    response = auth_client.patch(
        "/users/me",
        json={}
    )

    assert response.status_code == 400


def test_update_profile_invalid_email(auth_client):
    response = auth_client.patch(
        "/users/me",
        json={"email": "not-an-email"}
    )

    assert response.status_code == 422


# CHANGE PASSWORD
def test_change_password_success(auth_client, db_session):
    response = auth_client.post(
        "/users/me/change-password",
        json={
            "current_password": "Test@12345",
            "new_password": "NewPassword@123"
        }
    )

    assert response.status_code == 200
    assert response.json()["message"] == "Password updated successfully"

    from models import User

    user = db_session.query(User).filter(
        User.username == "testuser"
    ).first()

    assert verify_password(
        "NewPassword@123",
        user.password
    )


def test_change_password_wrong_current_password(auth_client):
    response = auth_client.post(
        "/users/me/change-password",
        json={
            "current_password": "WrongPassword123",
            "new_password": "NewPassword@123"
        }
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Current password is incorrect"


def test_change_password_same_password(auth_client):
    response = auth_client.post(
        "/users/me/change-password",
        json={
            "current_password": "Test@12345",
            "new_password": "Test@12345"
        }
    )

    assert response.status_code == 400


def test_change_password_too_short(auth_client):
    response = auth_client.post(
        "/users/me/change-password",
        json={
            "current_password": "Test@12345",
            "new_password": "short"
        }
    )

    assert response.status_code == 422

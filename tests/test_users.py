
from rate_limiter import limiter


def test_login_rate_limit(client):
    # Clear previous rate-limit records
    limiter.reset()

    try:
        # First 5 requests should reach the login endpoint
        for _ in range(5):
            response = client.post(
                "/users/login",
                json={
                    "username": "unknownuser",
                    "password": "WrongPassword123"
                }
            )

            assert response.status_code == 401

        # Sixth request should be blocked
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

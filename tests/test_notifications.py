
def test_get_notifications_without_authentication(client):
    response = client.get("/notifications/me")

    assert response.status_code == 401



def test_user_can_get_own_notifications(
    auth_client, db_session
):
    from models import Notification, Projects

    # Create a project first
    project = Projects(
        project_name="Notification Test Project",
        project_description="Testing notifications",
        project_status="active",
        user_id=1
    )

    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    # Create notification for the authenticated user
    notification = Notification(
        user_id=1,
        project_id=project.id,
        task_id=None,
        message="Test notification",
        is_read=False
    )

    db_session.add(notification)
    db_session.commit()

    # Retrieve notifications
    response = auth_client.get("/notifications/me")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["message"] == "Test notification"
    assert response.json()[0]["is_read"] is False




def test_user_cannot_see_another_users_notifications(
    auth_client, create_user, db_session
):
    from models import Notification, Projects

    # Create a project for User A
    project = Projects(
        project_name="Private Notification Project",
        project_description="Testing notification privacy",
        project_status="active",
        user_id=1
    )

    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    # Create notification for User A
    notification = Notification(
        user_id=1,
        project_id=project.id,
        message="Private notification",
        is_read=False
    )

    db_session.add(notification)
    db_session.commit()

    # Create User B
    user_b, client_b = create_user(
        "notifyuser",
        "notifyuser@example.com"
    )

    # User B retrieves their notifications
    response = client_b.get("/notifications/me")

    assert response.status_code == 200
    assert response.json() == []



def test_user_can_mark_notification_as_read(
    auth_client, db_session
):
    from models import Notification, Projects

    # Create a project
    project = Projects(
        project_name="Read Notification Project",
        project_description="Testing read status",
        project_status="active",
        user_id=1
    )

    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    # Create an unread notification
    notification = Notification(
        user_id=1,
        project_id=project.id,
        message="Mark this as read",
        is_read=False
    )

    db_session.add(notification)
    db_session.commit()
    db_session.refresh(notification)

    # Mark notification as read
    response = auth_client.patch(
        f"/notifications/{notification.id}/read"
    )

    assert response.status_code == 200
    assert response.json()["is_read"] is True

def test_user_cannot_mark_another_users_notification_as_read(
    auth_client, create_user, db_session
):
    from models import Notification, Projects

    project = Projects(
        project_name="Ownership Test Project",
        project_description="Testing notification ownership",
        project_status="active",
        user_id=1
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    notification = Notification(
        user_id=1,
        project_id=project.id,
        message="Private notification",
        is_read=False
    )
    db_session.add(notification)
    db_session.commit()
    db_session.refresh(notification)

    user_b, client_b = create_user(
        "anotheruser",
        "anotheruser@example.com"
    )

    response = client_b.patch(
        f"/notifications/{notification.id}/read"
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Notification not found"


def test_user_can_delete_own_notification(auth_client, db_session):
    from models import Notification, Projects

    project = Projects(
        project_name="Delete Notification Project",
        project_description="Testing deletion",
        project_status="active",
        user_id=1
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    notification = Notification(
        user_id=1,
        project_id=project.id,
        message="Delete this notification",
        is_read=False
    )
    db_session.add(notification)
    db_session.commit()
    db_session.refresh(notification)

    response = auth_client.delete(
        f"/notifications/{notification.id}"
    )

    assert response.status_code == 200
    assert response.json()["message"] == "Notification deleted successfully"

    deleted = db_session.query(Notification).filter(
        Notification.id == notification.id
    ).first()

    assert deleted is None    

def test_user_cannot_delete_another_users_notification(
    auth_client, create_user, db_session
):
    from models import Notification, Projects

    project = Projects(
        project_name="Private Delete Project",
        project_description="Testing deletion permissions",
        project_status="active",
        user_id=1
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    notification = Notification(
        user_id=1,
        project_id=project.id,
        message="Private notification",
        is_read=False
    )
    db_session.add(notification)
    db_session.commit()
    db_session.refresh(notification)

    user_b, client_b = create_user(
        "deleteuser",
        "deleteuser@example.com"
    )

    response = client_b.delete(
        f"/notifications/{notification.id}"
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Notification not found"

    # Confirm notification still exists
    existing = db_session.query(Notification).filter(
        Notification.id == notification.id
    ).first()

    assert existing is not None

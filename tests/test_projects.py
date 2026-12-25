
def test_create_project(client):
    response = client.post(
        "/projects/",
        json={
            "project_name": "Test Project",
            "project_description": "A project for testing",
            "project_status": "active"
        }
    )

    assert response.status_code == 401
def test_create_project_success(auth_client):
    response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Test Project",
            "project_description": "Testing project creation",
            "project_status": "active"
        }
    )

    assert response.status_code == 201
    assert response.json()["project_name"] == "Test Project"

def test_get_my_projects(auth_client):
    response = auth_client.get("/projects/")

    assert response.status_code == 200
    assert response.json() == []    


def test_user_cannot_access_another_users_project(
    auth_client, db_session
):
    from models import User, Projects
    from password import hash_password
    from security import create_access_token

    # Create another user
    other_user = User(
        username="otheruser",
        email="other@example.com",
        password=hash_password("Other@12345")
    )

    db_session.add(other_user)
    db_session.commit()
    db_session.refresh(other_user)

    # Create a project owned by the other user
    project = Projects(
        project_name="Private Project",
        project_description="This belongs to another user",
        project_status="active",
        user_id=other_user.id
    )

    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    # Current user tries to access the project
    response = auth_client.get(f"/projects/{project.id}")

    assert response.status_code == 403
    assert response.json()["detail"] == "You don't have access to this project"

def test_user_cannot_update_another_users_project(
    auth_client, db_session
):
    from models import User, Projects
    from password import hash_password

    other_user = User(
        username="otheruser",
        email="other@example.com",
        password=hash_password("Other@12345")
    )

    db_session.add(other_user)
    db_session.commit()
    db_session.refresh(other_user)

    project = Projects(
        project_name="Private Project",
        project_description="Another user's project",
        project_status="active",
        user_id=other_user.id
    )

    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    response = auth_client.patch(
        f"/projects/{project.id}",
        json={"project_name": "Hacked Project"}
    )

    assert response.status_code == 403

def test_user_cannot_delete_another_users_project(
    auth_client, db_session
):
    from models import User, Projects
    from password import hash_password

    other_user = User(
        username="otheruser",
        email="other@example.com",
        password=hash_password("Other@12345")
    )

    db_session.add(other_user)
    db_session.commit()
    db_session.refresh(other_user)

    project = Projects(
        project_name="Private Project",
        project_description="Another user's project",
        project_status="active",
        user_id=other_user.id
    )

    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    response = auth_client.delete(
        f"/projects/{project.id}"
    )

    assert response.status_code == 403

def test_users_can_only_see_their_own_projects(
    auth_client, create_user
):
    # Create a second user
    user_b, client_b = create_user(
        "userb",
        "userb@example.com"
    )

    # User A creates a project
    response_a = auth_client.post(
        "/projects/",
        json={
            "project_name": "User A Project",
            "project_description": "Private project of user A",
            "project_status": "active"
        }
    )

    assert response_a.status_code == 201

    # User B retrieves their projects
    response_b = client_b.get("/projects/")

    assert response_b.status_code == 200
    assert response_b.json() == []

def test_accepted_member_can_access_project(
    auth_client, create_user, db_session
):
    from models import ProjectMember

    # Owner creates a project
    response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Team Project",
            "project_description": "Project for membership testing",
            "project_status": "active"
        }
    )

    assert response.status_code == 201
    project_id = response.json()["id"]

    # Create another user
    member, member_client = create_user(
        "member1",
        "member1@example.com"
    )

    # Create accepted membership
    membership = ProjectMember(
        project_id=project_id,
        user_id=member.id,
        role="member",
        status="accepted"
    )

    db_session.add(membership)
    db_session.commit()

    # Member accesses the project
    response = member_client.get(f"/projects/{project_id}")

    assert response.status_code == 200
    assert response.json()["project_name"] == "Team Project"

def test_pending_member_cannot_access_project(
    auth_client, create_user, db_session
):
    from models import ProjectMember

    # Owner creates project
    response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Pending Test",
            "project_description": "Testing pending membership",
            "project_status": "active"
        }
    )

    assert response.status_code == 201
    project_id = response.json()["id"]

    # Create another user
    member, member_client = create_user(
        "pendinguser",
        "pending@example.com"
    )

    # Create pending membership
    membership = ProjectMember(
        project_id=project_id,
        user_id=member.id,
        role="member",
        status="pending"
    )

    db_session.add(membership)
    db_session.commit()

    # Pending user tries to access project
    response = member_client.get(f"/projects/{project_id}")

    assert response.status_code == 403
    assert response.json()["detail"] == "You don't have access to this project"

def test_invitation_acceptance_grants_project_access(
    auth_client, create_user
):
    # Owner creates a project
    response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Invitation Test",
            "project_description": "Testing invitation workflow",
            "project_status": "active"
        }
    )

    assert response.status_code == 201
    project_id = response.json()["id"]

    # Create another user
    member, member_client = create_user(
        "inviteuser",
        "inviteuser@example.com"
    )

    # Owner invites the user
    invite_response = auth_client.post(
        f"/projects/{project_id}/invite",
        json={"username": "inviteuser"}
    )

    assert invite_response.status_code == 201
    print("INVITATION RESPONSE:", invite_response.json())
    assert invite_response.json()["status"] == "pending"

    # Before accepting, access should be forbidden
    access_response = member_client.get(
        f"/projects/{project_id}"
    )

    assert access_response.status_code == 403

    # User accepts invitation
    accept_response = member_client.post(
        f"/projects/{project_id}/accept"
    )

    assert accept_response.status_code == 200
    assert accept_response.json()["status"] == "accepted"

    # After accepting, access should be granted
    access_response = member_client.get(
        f"/projects/{project_id}"
    )

    assert access_response.status_code == 200
    assert access_response.json()["project_name"] == "Invitation Test"

def test_invitation_rejection(
    auth_client, create_user
):
    # Owner creates a project
    response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Rejection Test",
            "project_description": "Testing invitation rejection",
            "project_status": "active"
        }
    )

    assert response.status_code == 201
    project_id = response.json()["id"]

    # Create another user
    member, member_client = create_user(
        "rejectuser",
        "rejectuser@example.com"
    )

    # Owner invites the user
    invite_response = auth_client.post(
        f"/projects/{project_id}/invite",
        json={"username": "rejectuser"}
    )

    assert invite_response.status_code == 201
    assert invite_response.json()["status"] == "pending"

    # User rejects invitation
    reject_response = member_client.post(
        f"/projects/{project_id}/reject"
    )

    assert reject_response.status_code == 200
    assert reject_response.json()["status"] == "rejected"

    # Rejected user cannot access the project
    access_response = member_client.get(
        f"/projects/{project_id}"
    )

    assert access_response.status_code == 403


def test_owner_can_delete_project_with_related_records(
    auth_client, create_user, db_session
):
    from models import (
        Projects,
        ProjectMember,
        Task,
        ActivityLog,
        Notification,
        User,
    )

    # Create project.
    response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Delete Test Project",
            "project_description": "Testing complete deletion",
            "project_status": "active"
        }
    )

    assert response.status_code == 201
    project_id = response.json()["id"]

    # Create another user.
    member, _ = create_user(
        "delete_member",
        "delete_member@example.com"
    )

    # Add project membership.
    membership = ProjectMember(
        project_id=project_id,
        user_id=member.id,
        role="member",
        status="accepted"
    )

    # Add task.
    task = Task(
        project_id=project_id,
        title="Test Task",
        description="Task for deletion testing",
        status="todo",
        priority="medium"
    )

    db_session.add_all([membership, task])
    db_session.commit()
    db_session.refresh(task)

    # Add activity log and notification.
    activity = ActivityLog(
        user_id=member.id,
        project_id=project_id,
        task_id=task.id,
        action="created",
        description="Test activity"
    )

    notification = Notification(
        user_id=member.id,
        project_id=project_id,
        task_id=task.id,
        message="Test notification"
    )

    db_session.add_all([activity, notification])
    db_session.commit()

    # Delete project as owner.
    delete_response = auth_client.delete(
        f"/projects/{project_id}"
    )

    assert delete_response.status_code == 200

    # Verify project and all related records are deleted.
    assert db_session.query(Projects).filter_by(
        id=project_id
    ).first() is None

    assert db_session.query(ProjectMember).filter_by(
        project_id=project_id
    ).count() == 0

    assert db_session.query(Task).filter_by(
        project_id=project_id
    ).count() == 0

    assert db_session.query(ActivityLog).filter_by(
        project_id=project_id
    ).count() == 0

    assert db_session.query(Notification).filter_by(
        project_id=project_id
    ).count() == 0

    # Member account must remain intact.
    assert db_session.query(User).filter_by(
        id=member.id
    ).first() is not None

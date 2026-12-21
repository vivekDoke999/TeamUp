
def test_create_task_success(auth_client):
    # Create a project first
    project_response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Task Test Project",
            "project_description": "Testing tasks",
            "project_status": "active"
        }
    )

    assert project_response.status_code == 201
    project_id = project_response.json()["id"]

    # Create a task
    response = auth_client.post(
        f"/tasks/{project_id}",
        json={
            "title": "Test Task",
            "description": "Testing task creation",
            "status": "todo",
            "priority": "medium"
        }
    )

    assert response.status_code == 201
    assert response.json()["title"] == "Test Task"
    assert response.json()["project_id"] == project_id



def test_create_task_without_authentication(client):
    response = client.post(
        "/tasks/1",
        json={
            "title": "Unauthorized Task",
            "description": "Should not be created",
            "status": "todo",
            "priority": "medium"
        }
    )

    assert response.status_code == 401


def test_get_project_tasks(auth_client):
    # Create a project
    project_response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Task Retrieval Project",
            "project_description": "Testing task retrieval",
            "project_status": "active"
        }
    )

    project_id = project_response.json()["id"]

    # Create a task
    auth_client.post(
        f"/tasks/{project_id}",
        json={
            "title": "Retrieve Me",
            "description": "Testing retrieval",
            "status": "todo",
            "priority": "medium"
        }
    )

    # Retrieve project tasks
    response = auth_client.get(f"/tasks/{project_id}")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["title"] == "Retrieve Me"



def test_outsider_cannot_view_project_tasks(
    auth_client, create_user
):
    # Owner creates a project
    project_response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Private Task Project",
            "project_description": "Testing access control",
            "project_status": "active"
        }
    )

    project_id = project_response.json()["id"]

    # Create another user
    outsider, outsider_client = create_user(
        "outsider1",
        "outsider1@example.com"
    )

    # Outsider tries to view project tasks
    response = outsider_client.get(
        f"/tasks/{project_id}"
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "You don't have access to this project"


def test_update_task(auth_client):
    # Create a project
    project_response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Update Task Project",
            "project_description": "Testing task updates",
            "project_status": "active"
        }
    )

    project_id = project_response.json()["id"]

    # Create a task
    task_response = auth_client.post(
        f"/tasks/{project_id}",
        json={
            "title": "Old Task Title",
            "description": "Old description",
            "status": "todo",
            "priority": "medium"
        }
    )

    task_id = task_response.json()["id"]

    # Update the task
    response = auth_client.patch(
        f"/tasks/{project_id}/{task_id}",
        json={
            "title": "Updated Task Title",
            "status": "in_progress"
        }
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Updated Task Title"
    assert response.json()["status"] == "in_progress"


def test_delete_task(auth_client):
    # Create a project
    project_response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Delete Task Project",
            "project_description": "Testing task deletion",
            "project_status": "active"
        }
    )

    project_id = project_response.json()["id"]

    # Create a task
    task_response = auth_client.post(
        f"/tasks/{project_id}",
        json={
            "title": "Task to Delete",
            "description": "This task will be deleted",
            "status": "todo",
            "priority": "medium"
        }
    )

    task_id = task_response.json()["id"]

    # Delete the task
    response = auth_client.delete(
        f"/tasks/{project_id}/{task_id}"
    )

    assert response.status_code == 200

    # Verify task no longer exists
    get_response = auth_client.get(
        f"/tasks/{project_id}/{task_id}"
    )

    assert get_response.status_code == 404


def test_member_cannot_delete_task(
    auth_client, create_user, db_session
):
    from models import ProjectMember

    # Owner creates a project
    project_response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Member Delete Test",
            "project_description": "Testing member permissions",
            "project_status": "active"
        }
    )

    project_id = project_response.json()["id"]

    # Owner creates a task
    task_response = auth_client.post(
        f"/tasks/{project_id}",
        json={
            "title": "Protected Task",
            "description": "Only owner or admin can delete",
            "status": "todo",
            "priority": "medium"
        }
    )

    task_id = task_response.json()["id"]

    # Create an ordinary member
    member, member_client = create_user(
        "taskmember",
        "taskmember@example.com"
    )

    membership = ProjectMember(
        project_id=project_id,
        user_id=member.id,
        role="member",
        status="accepted"
    )

    db_session.add(membership)
    db_session.commit()

    # Member tries to delete the task
    response = member_client.delete(
        f"/tasks/{project_id}/{task_id}"
    )

    assert response.status_code == 403

    # Verify the task still exists
    get_response = auth_client.get(
        f"/tasks/{project_id}/{task_id}"
    )

    assert get_response.status_code == 200


def test_create_task_with_due_date(auth_client):
    project_response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Due Date Test Project",
            "project_description": "Testing task due dates",
            "project_status": "active"
        }
    )

    assert project_response.status_code == 201
    project_id = project_response.json()["id"]

    response = auth_client.post(
        f"/tasks/{project_id}",
        json={
            "title": "Task With Deadline",
            "description": "Testing due date creation",
            "priority": "high",
            "due_date": "2026-12-25"
        }
    )

    assert response.status_code == 201
    assert response.json()["title"] == "Task With Deadline"
    assert response.json()["due_date"] == "2026-12-25"


def test_update_task_due_date(auth_client):
    project_response = auth_client.post(
        "/projects/",
        json={
            "project_name": "Update Due Date Project",
            "project_description": "Testing due date updates",
            "project_status": "active"
        }
    )

    assert project_response.status_code == 201
    project_id = project_response.json()["id"]

    task_response = auth_client.post(
        f"/tasks/{project_id}",
        json={
            "title": "Task To Update",
            "description": "Testing deadline updates",
            "priority": "medium"
        }
    )

    assert task_response.status_code == 201
    task_id = task_response.json()["id"]
    assert task_response.json()["due_date"] is None

    response = auth_client.patch(
        f"/tasks/{project_id}/{task_id}",
        json={
            "due_date": "2026-12-28"
        }
    )

    assert response.status_code == 200
    assert response.json()["due_date"] == "2026-12-28"

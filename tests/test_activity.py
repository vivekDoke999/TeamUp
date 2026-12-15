
def test_get_activity_without_authentication(client):
    response = client.get("/activities/1")

    assert response.status_code == 401



def test_project_owner_can_view_activity(auth_client, db_session):
    from models import Projects, ActivityLog

    project = Projects(
        project_name="Activity Test Project",
        project_description="Testing activity logs",
        project_status="active",
        user_id=1
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    activity = ActivityLog(
        action="project_created",
        description="Created test project",
        user_id=1,
        project_id=project.id
    )
    db_session.add(activity)
    db_session.commit()

    response = auth_client.get(
        f"/activities/{project.id}"
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["action"] == "project_created"
    assert response.json()[0]["description"] == "Created test project"


def test_outsider_cannot_view_project_activity(
    auth_client, create_user, db_session
):
    from models import Projects

    project = Projects(
        project_name="Private Activity Project",
        project_description="Testing access control",
        project_status="active",
        user_id=1
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    user_b, client_b = create_user(
        "activityuser",
        "activityuser@example.com"
    )

    response = client_b.get(
        f"/activities/{project.id}"
    )

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "You don't have access to this project"
    )
def test_accepted_member_can_view_project_activity(
    auth_client, create_user, db_session
):
    from models import Projects, ProjectMember, ActivityLog

    project = Projects(
        project_name="Member Activity Project",
        project_description="Testing member access",
        project_status="active",
        user_id=1
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    user_b, client_b = create_user(
        "memberactivity",
        "memberactivity@example.com"
    )

    membership = ProjectMember(
        project_id=project.id,
        user_id=user_b.id,
        role="member",
        status="accepted"
    )
    db_session.add(membership)

    activity = ActivityLog(
        action="task_created",
        description="Created a test task",
        user_id=1,
        project_id=project.id
    )
    db_session.add(activity)
    db_session.commit()

    response = client_b.get(
        f"/activities/{project.id}"
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["action"] == "task_created"


def test_pending_member_cannot_view_project_activity(
    auth_client, create_user, db_session
):
    from models import Projects, ProjectMember

    project = Projects(
        project_name="Pending Member Project",
        project_description="Testing pending access",
        project_status="active",
        user_id=1
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    user_b, client_b = create_user(
        "pendingactivity",
        "pendingactivity@example.com"
    )

    membership = ProjectMember(
        project_id=project.id,
        user_id=user_b.id,
        role="member",
        status="pending"
    )
    db_session.add(membership)
    db_session.commit()

    response = client_b.get(
        f"/activities/{project.id}"
    )

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "You don't have access to this project"
    )



def test_activity_for_nonexistent_project_returns_404(auth_client):
    response = auth_client.get("/activities/99999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Project not found"




def test_creating_task_generates_activity_log(
    auth_client, db_session
):
    from models import Projects

    project = Projects(
        project_name="Task Activity Project",
        project_description="Testing automatic activity logs",
        project_status="active",
        user_id=1
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    # Create a task
    task_response = auth_client.post(
        f"/tasks/{project.id}",
        json={
            "title": "Test Activity Task",
            "description": "Testing task creation"
        }
    )

    assert task_response.status_code == 201

    # Fetch project activity logs
    response = auth_client.get(
        f"/activities/{project.id}"
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["action"] == "task_created"
    assert response.json()[0]["description"] == (
        "Created task: Test Activity Task"
    )



def test_updating_task_generates_activity_log(
    auth_client, db_session
):
    from models import Projects

    project = Projects(
        project_name="Update Activity Project",
        project_description="Testing task updates",
        project_status="active",
        user_id=1
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    # Create a task
    task_response = auth_client.post(
        f"/tasks/{project.id}",
        json={
            "title": "Original Task",
            "description": "Original description"
        }
    )
    assert task_response.status_code == 201

    task_id = task_response.json()["id"]

    # Update the task
    update_response = auth_client.patch(
        f"/tasks/{project.id}/{task_id}",
        json={"title": "Updated Task"}
    )
    assert update_response.status_code == 200

    # Check activity logs
    response = auth_client.get(
        f"/activities/{project.id}"
    )

    assert response.status_code == 200

    actions = [log["action"] for log in response.json()]
    assert "task_created" in actions
    assert "task_updated" in actions

    descriptions = [
        log["description"] for log in response.json()
    ]
    assert "Updated task: Updated Task" in descriptions



def test_deleting_task_generates_activity_log(
    auth_client, db_session
):
    from models import Projects

    project = Projects(
        project_name="Delete Activity Project",
        project_description="Testing task deletion",
        project_status="active",
        user_id=1
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)

    # Create a task
    task_response = auth_client.post(
        f"/tasks/{project.id}",
        json={
            "title": "Task To Delete",
            "description": "Testing deletion activity"
        }
    )
    assert task_response.status_code == 201

    task_id = task_response.json()["id"]

    # Delete the task
    delete_response = auth_client.delete(
        f"/tasks/{project.id}/{task_id}"
    )
    assert delete_response.status_code == 200

    # Check activity logs
    response = auth_client.get(
        f"/activities/{project.id}"
    )

    assert response.status_code == 200

    actions = [log["action"] for log in response.json()]
    assert "task_created" in actions
    assert "task_deleted" in actions

    descriptions = [
        log["description"] for log in response.json()
    ]
    assert "Deleted task: Task To Delete" in descriptions


from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import crud
from database import get_db
from schemas import (
    ProjectCreate,
    ProjectUpdate,
    ProjectMemberCreate,
    ProjectMemberRoleUpdate
)
from security import get_current_user

router = APIRouter()


# CREATE PROJECT
@router.post("/", status_code=201)
def create_project(
    project: ProjectCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return crud.create_project(db, project, current_user.id)


# READ ALL MY PROJECTS
@router.get("/")
def get_all_projects(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return crud.get_all_projects(db, current_user.id)


# READ MY PROJECT BY ID
@router.get("/{project_id}")
def get_project_by_id(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    # Owner has access
    if db_project.user_id == current_user.id:
        return db_project

    # Check accepted membership
    db_member = crud.get_project_member(
        db, project_id, current_user.id
    )

    if db_member is None or db_member.status != "accepted":
        raise HTTPException(
            status_code=403,
            detail="You don't have access to this project"
        )

    return db_project


# UPDATE MY PROJECT
@router.put("/{project_id}")
def update_project(
    project_id: int,
    project: ProjectCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None or db_project.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")

    updated_project = crud.update_project(db, project_id, project)
    return updated_project


# PARTIAL UPDATE MY PROJECT
@router.patch("/{project_id}")
def update_project_partial(
    project_id: int,
    project: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None or db_project.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")

    updated_project = crud.update_project_partial(db, project_id, project)

    if updated_project is None:
        raise HTTPException(status_code=400, detail="Invalid update data")

    if not updated_project:
        raise HTTPException(status_code=400, detail="No fields provided")

    return updated_project


# DELETE MY PROJECT
@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None or db_project.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")

    crud.delete_project(db, project_id)

    return {"message": "Project deleted successfully"}
# INVITE USER TO PROJECT
@router.post("/{project_id}/invite", status_code=201)
def invite_project_member(
    project_id: int,
    invitation: ProjectMemberCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    # Owner has permission
    if db_project.user_id != current_user.id:

        db_member = crud.get_project_member(
            db, project_id, current_user.id
        )

        if (
            db_member is None
            or db_member.status != "accepted"
            or db_member.role != "admin"
        ):
            raise HTTPException(
                status_code=403,
                detail="Only owner or project admin can invite members"
            )

    invited_user = crud.get_user_by_username(db, invitation.username)

    if invited_user is None:
        raise HTTPException(status_code=404, detail="User not found")

    if invited_user.id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot invite yourself")

    existing_member = crud.get_project_member(db, project_id, invited_user.id)

    if existing_member is not None:
        raise HTTPException(status_code=409, detail="User already invited or a member")

    return crud.create_project_invitation(db, project_id, invited_user.id)
# ACCEPT PROJECT INVITATION
@router.post("/{project_id}/accept")
def accept_project_invitation(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Find invitation for the logged-in user
    db_member = crud.get_project_member(
        db,
        project_id,
        current_user.id
    )

    if db_member is None:
        raise HTTPException(
            status_code=404,
            detail="Invitation not found"
        )

    # Check invitation status
    if db_member.status != "pending":
        raise HTTPException(
            status_code=400,
            detail="Invitation is not pending"
        )

    # Accept invitation
    updated_member = crud.update_project_member_status(
        db,
        db_member,
        "accepted"
    )

    return updated_member

# REJECT PROJECT INVITATION
@router.post("/{project_id}/reject")
def reject_project_invitation(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Find invitation
    db_member = crud.get_project_member(
        db,
        project_id,
        current_user.id
    )

    if db_member is None:
        raise HTTPException(
            status_code=404,
            detail="Invitation not found"
        )

    # Check invitation status
    if db_member.status != "pending":
        raise HTTPException(
            status_code=400,
            detail="Invitation is not pending"
        )

    # Reject invitation
    updated_member = crud.update_project_member_status(
        db,
        db_member,
        "rejected"
    )

    return updated_member

# GET MY PENDING INVITATIONS
@router.get("/invitations/me")
def get_my_invitations(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return crud.get_user_invitations(db, current_user.id)

# GET ALL MEMBERS OF A PROJECT
@router.get("/{project_id}/members")
def get_project_members(
    project_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    # Owner has access
    if db_project.user_id == current_user.id:
        return crud.get_project_members(db, project_id)

    # Check whether user is an accepted admin
    db_member = crud.get_project_member(
        db, project_id, current_user.id
    )

    if (
        db_member is None
        or db_member.status != "accepted"
        or db_member.role != "admin"
    ):
        raise HTTPException(
            status_code=403,
            detail="Only owner or project admin can view members"
        )

    return crud.get_project_members(db, project_id)


# REMOVE MEMBER FROM PROJECT
@router.delete("/{project_id}/members/{user_id}")

def remove_project_member(
    project_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    # Check whether current user is owner or accepted admin
    if db_project.user_id != current_user.id:
        current_member = crud.get_project_member(
            db, project_id, current_user.id
        )

        if (
            current_member is None
            or current_member.status != "accepted"
            or current_member.role != "admin"
        ):
            raise HTTPException(
                status_code=403,
                detail="Only owner or project admin can remove members"
            )

    # Find target member
    db_member = crud.get_project_member(
        db, project_id, user_id
    )

    if db_member is None:
        raise HTTPException(
            status_code=404,
            detail="Project member not found"
        )

    # Admin cannot remove another admin
    if (
        db_project.user_id != current_user.id
        and db_member.role == "admin"
    ):
        raise HTTPException(
            status_code=403,
            detail="Admins cannot remove other admins"
        )

    crud.remove_project_member(db, db_member)

    return {"message": "Member removed successfully"}

# UPDATE PROJECT MEMBER ROLE
@router.patch("/{project_id}/members/{user_id}/role")
def update_member_role(
    project_id: int,
    user_id: int,
    role_data: ProjectMemberRoleUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    db_project = crud.get_project_by_id(db, project_id)

    if db_project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    if db_project.user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="Only project owner can change member roles"
        )

    if role_data.role not in ["admin", "member"]:
        raise HTTPException(
            status_code=400,
            detail="Role must be admin or member"
        )

    db_member = crud.get_project_member(db, project_id, user_id)

    if db_member is None:
        raise HTTPException(
            status_code=404,
            detail="Project member not found"
        )

    if db_member.status != "accepted":
        raise HTTPException(
            status_code=400,
            detail="Only accepted members can have their role changed"
        )

    updated_member = crud.update_project_member_role(
        db, db_member, role_data.role
    )

    return updated_member
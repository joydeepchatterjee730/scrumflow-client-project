"""
Sprint CRUD routes
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import User, Sprint, Project
from app.schemas import SprintCreate, SprintResponse, SprintDetail, SprintBase
from app.routes.auth import get_current_user

router = APIRouter()

@router.post("/", response_model=SprintResponse)
async def create_sprint(
    sprint: SprintCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new sprint"""
    # Verify project exists and user has access
    project = db.query(Project).filter(Project.id == sprint.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_sprint = Sprint(
        project_id=sprint.project_id,
        name=sprint.name,
        goal=sprint.goal,
        start_date=sprint.start_date,
        end_date=sprint.end_date,
        status=sprint.status
    )
    db.add(db_sprint)
    db.commit()
    db.refresh(db_sprint)
    return SprintResponse.from_orm(db_sprint)

@router.get("/{sprint_id}", response_model=SprintDetail)
async def get_sprint(
    sprint_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get sprint details"""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    # Check authorization
    project = sprint.project
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return SprintDetail.from_orm(sprint)

@router.put("/{sprint_id}", response_model=SprintResponse)
async def update_sprint(
    sprint_id: int,
    sprint_data: SprintBase,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update sprint"""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    # Check authorization
    project = sprint.project
    if project.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    sprint.name = sprint_data.name
    sprint.goal = sprint_data.goal
    sprint.start_date = sprint_data.start_date
    sprint.end_date = sprint_data.end_date
    sprint.status = sprint_data.status
    
    db.commit()
    db.refresh(sprint)
    return SprintResponse.from_orm(sprint)

@router.delete("/{sprint_id}")
async def delete_sprint(
    sprint_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete sprint"""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    # Check authorization
    project = sprint.project
    if project.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db.delete(sprint)
    db.commit()
    return {"message": "Sprint deleted"}

@router.get("/project/{project_id}", response_model=List[SprintResponse])
async def list_project_sprints(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all sprints for a project"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    sprints = db.query(Sprint).filter(Sprint.project_id == project_id).all()
    return [SprintResponse.from_orm(s) for s in sprints]

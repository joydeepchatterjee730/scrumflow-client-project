"""
Discussion routes
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import User, Discussion, Project
from app.schemas import DiscussionCreate, DiscussionResponse
from app.routes.auth import get_current_user

router = APIRouter()

@router.post("/", response_model=DiscussionResponse)
async def create_discussion(
    discussion: DiscussionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new discussion"""
    # Verify project exists
    project = db.query(Project).filter(Project.id == discussion.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_discussion = Discussion(
        project_id=discussion.project_id,
        author_id=current_user.id,
        title=discussion.title,
        content=discussion.content
    )
    db.add(db_discussion)
    db.commit()
    db.refresh(db_discussion)
    return DiscussionResponse.from_orm(db_discussion)

@router.get("/{discussion_id}", response_model=DiscussionResponse)
async def get_discussion(
    discussion_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get discussion"""
    discussion = db.query(Discussion).filter(Discussion.id == discussion_id).first()
    if not discussion:
        raise HTTPException(status_code=404, detail="Discussion not found")
    
    # Check authorization
    project = discussion.project
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return DiscussionResponse.from_orm(discussion)

@router.put("/{discussion_id}", response_model=DiscussionResponse)
async def update_discussion(
    discussion_id: int,
    discussion_data: DiscussionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update discussion"""
    discussion = db.query(Discussion).filter(Discussion.id == discussion_id).first()
    if not discussion:
        raise HTTPException(status_code=404, detail="Discussion not found")
    
    # Only author can update
    if discussion.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    discussion.title = discussion_data.title
    discussion.content = discussion_data.content
    db.commit()
    db.refresh(discussion)
    return DiscussionResponse.from_orm(discussion)

@router.delete("/{discussion_id}")
async def delete_discussion(
    discussion_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete discussion"""
    discussion = db.query(Discussion).filter(Discussion.id == discussion_id).first()
    if not discussion:
        raise HTTPException(status_code=404, detail="Discussion not found")
    
    # Only author or project creator can delete
    if discussion.author_id != current_user.id and discussion.project.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db.delete(discussion)
    db.commit()
    return {"message": "Discussion deleted"}

@router.get("/project/{project_id}", response_model=List[DiscussionResponse])
async def list_project_discussions(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all discussions for a project"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    discussions = db.query(Discussion).filter(
        Discussion.project_id == project_id
    ).order_by(Discussion.created_at.desc()).all()
    
    return [DiscussionResponse.from_orm(d) for d in discussions]

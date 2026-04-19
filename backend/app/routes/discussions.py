"""
Discussion routes
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from fastapi.encoders import jsonable_encoder

from app.database import get_db
from app.models import User, Discussion, Project
from app.schemas import DiscussionCreate, DiscussionResponse
from app.routes.auth import get_current_user
from app.websockets import manager
from app.services import NotificationService
from app.services.pagination import PaginationParams, PaginatedResponse, paginate_query, create_paginated_response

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
    
    # Trigger notification for new discussion
    NotificationService.trigger_discussion_message_notification(db, db_discussion.id, current_user.id)
    
    # Broadcast to websocket
    await manager.broadcast_discussion_update(
        project.id, 
        jsonable_encoder(DiscussionResponse.from_orm(db_discussion)),
        "discussion_created"
    )
    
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
    
    # Broadcast to websocket
    await manager.broadcast_discussion_update(
        discussion.project_id,
        jsonable_encoder(DiscussionResponse.from_orm(discussion)),
        "discussion_updated"
    )
    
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

@router.get("/project/{project_id}", response_model=PaginatedResponse[DiscussionResponse])
async def list_project_discussions(
    project_id: int,
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all discussions for a project with pagination"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    query = db.query(Discussion).filter(Discussion.project_id == project_id)
    
    # Apply pagination
    paginated_query, pagination_info = paginate_query(query, pagination)
    discussions = paginated_query.all()
    
    return create_paginated_response(discussions, pagination_info)

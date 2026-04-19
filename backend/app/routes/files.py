"""
File upload and management routes
"""
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.models import User
from app.routes.auth import get_current_user
from app.schemas import FileAttachmentResponse
from app.services import FileService
from app.services.pagination import PaginationParams, PaginatedResponse, paginate_query, create_paginated_response

router = APIRouter()

@router.post("/upload", response_model=FileAttachmentResponse)
async def upload_file(
    file: UploadFile = File(...),
    project_id: Optional[int] = None,
    task_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Upload a file to a project or task"""
    if not project_id and not task_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either project_id or task_id must be provided"
        )
    
    try:
        attachment = await FileService.upload_file(
            file=file,
            db=db,
            uploaded_by=current_user.id,
            project_id=project_id,
            task_id=task_id
        )
        
        # Add download URL
        attachment.download_url = FileService.get_attachment_url(attachment)
        
        return FileAttachmentResponse.from_orm(attachment)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/{file_id}/download")
async def download_file(
    file_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Download a file"""
    from app.models import FileAttachment
    
    attachment = db.query(FileAttachment).filter(
        FileAttachment.id == file_id
    ).first()
    
    if not attachment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found"
        )
    
    # Check permissions (user must be project member or file uploader)
    if attachment.uploaded_by != current_user.id:
        if attachment.project:
            is_member = any(member.id == current_user.id for member in attachment.project.members)
            if not is_member and attachment.project.created_by != current_user.id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You don't have permission to download this file"
                )
        else:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to download this file"
            )
    
    # Check if file exists
    from pathlib import Path
    file_path = Path(attachment.file_path)
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found on disk"
        )
    
    return FileResponse(
        path=attachment.file_path,
        filename=attachment.file_name,
        media_type='application/octet-stream'
    )

@router.get("/project/{project_id}", response_model=List[FileAttachmentResponse])
async def get_project_files(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all files for a project"""
    from app.models import Project
    
    # Check if user is project member
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    
    is_member = any(member.id == current_user.id for member in project.members)
    if not is_member and project.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to view project files"
        )
    
    attachments = FileService.get_project_attachments(db, project_id)
    
    # Add download URLs
    response = []
    for attachment in attachments:
        attachment_data = FileAttachmentResponse.from_orm(attachment)
        attachment_data.download_url = FileService.get_attachment_url(attachment)
        response.append(attachment_data)
    
    return response

@router.get("/task/{task_id}", response_model=List[FileAttachmentResponse])
async def get_task_files(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all files for a task"""
    from app.models import Task
    
    # Check if user is project member
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    is_member = any(member.id == current_user.id for member in task.project.members)
    if not is_member and task.project.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to view task files"
        )
    
    attachments = FileService.get_task_attachments(db, task_id)
    
    # Add download URLs
    response = []
    for attachment in attachments:
        attachment_data = FileAttachmentResponse.from_orm(attachment)
        attachment_data.download_url = FileService.get_attachment_url(attachment)
        response.append(attachment_data)
    
    return response

@router.delete("/{file_id}")
async def delete_file(
    file_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a file"""
    success = FileService.delete_attachment(db, file_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found or you don't have permission to delete it"
        )
    return {"message": "File deleted successfully"}

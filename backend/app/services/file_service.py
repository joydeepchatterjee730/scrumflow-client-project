"""
File upload and management service
"""
import os
import uuid
from typing import Optional, List
from fastapi import UploadFile, HTTPException
from sqlalchemy.orm import Session
from app.models import FileAttachment, User, Task, Project
from app.schemas import FileAttachmentResponse
import shutil
from pathlib import Path

class FileService:
    """Service for managing file uploads and attachments"""
    
    # Allowed file extensions
    ALLOWED_EXTENSIONS = {
        'image': ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg'],
        'document': ['.pdf', '.doc', '.docx', '.txt', '.rtf', '.odt'],
        'spreadsheet': ['.xls', '.xlsx', '.csv', '.ods'],
        'presentation': ['.ppt', '.pptx', '.odp'],
        'archive': ['.zip', '.rar', '.7z', '.tar', '.gz'],
        'code': ['.py', '.js', '.ts', '.html', '.css', '.java', '.cpp', '.c', '.go', '.rs'],
        'other': []
    }
    
    # Maximum file size (50MB)
    MAX_FILE_SIZE = 50 * 1024 * 1024
    
    @staticmethod
    def get_file_type(filename: str) -> str:
        """Determine file type from extension"""
        ext = Path(filename).suffix.lower()
        for file_type, extensions in FileService.ALLOWED_EXTENSIONS.items():
            if ext in extensions:
                return file_type
        return 'other'
    
    @staticmethod
    def is_allowed_file(filename: str) -> bool:
        """Check if file extension is allowed"""
        ext = Path(filename).suffix.lower()
        all_extensions = []
        for extensions in FileService.ALLOWED_EXTENSIONS.values():
            all_extensions.extend(extensions)
        return ext in all_extensions
    
    @staticmethod
    async def upload_file(
        file: UploadFile,
        db: Session,
        uploaded_by: int,
        project_id: Optional[int] = None,
        task_id: Optional[int] = None
    ) -> FileAttachment:
        """Upload a file and create attachment record"""
        
        # Validate file
        if not FileService.is_allowed_file(file.filename):
            raise HTTPException(
                status_code=400,
                detail=f"File type not allowed. Allowed types: {', '.join(sum(FileService.ALLOWED_EXTENSIONS.values(), []))}"
            )
        
        # Check file size
        file.file.seek(0, 2)  # Seek to end
        file_size = file.file.tell()
        file.file.seek(0)  # Reset position
        
        if file_size > FileService.MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"File too large. Maximum size is {FileService.MAX_FILE_SIZE // (1024*1024)}MB"
            )
        
        # Generate unique filename
        file_extension = Path(file.filename).suffix
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        
        # Create upload directory if it doesn't exist
        upload_dir = Path("uploads")
        upload_dir.mkdir(exist_ok=True)
        
        # Create year/month subdirectories for better organization
        from datetime import datetime
        now = datetime.now()
        year_month_dir = upload_dir / str(now.year) / f"{now.month:02d}"
        year_month_dir.mkdir(parents=True, exist_ok=True)
        
        # Save file
        file_path = year_month_dir / unique_filename
        try:
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to save file: {str(e)}"
            )
        
        # Create database record
        attachment = FileAttachment(
            project_id=project_id,
            task_id=task_id,
            file_name=file.filename,
            file_path=str(file_path),
            uploaded_by=uploaded_by
        )
        db.add(attachment)
        db.commit()
        db.refresh(attachment)
        
        return attachment
    
    @staticmethod
    def get_attachment_url(attachment: FileAttachment) -> str:
        """Get URL for downloading attachment"""
        # In production, this would be a CDN or cloud storage URL
        # For now, return a local API endpoint
        return f"/api/files/{attachment.id}/download"
    
    @staticmethod
    def get_project_attachments(db: Session, project_id: int) -> List[FileAttachment]:
        """Get all attachments for a project"""
        return db.query(FileAttachment).filter(
            FileAttachment.project_id == project_id
        ).order_by(FileAttachment.uploaded_at.desc()).all()
    
    @staticmethod
    def get_task_attachments(db: Session, task_id: int) -> List[FileAttachment]:
        """Get all attachments for a task"""
        return db.query(FileAttachment).filter(
            FileAttachment.task_id == task_id
        ).order_by(FileAttachment.uploaded_at.desc()).all()
    
    @staticmethod
    def delete_attachment(db: Session, attachment_id: int, user_id: int) -> bool:
        """Delete an attachment (only if user uploaded it or is project creator)"""
        attachment = db.query(FileAttachment).filter(
            FileAttachment.id == attachment_id
        ).first()
        
        if not attachment:
            return False
        
        # Check permissions
        if attachment.uploaded_by != user_id:
            # Check if user is project creator
            if attachment.project:
                if attachment.project.created_by != user_id:
                    return False
            else:
                return False
        
        # Delete physical file
        try:
            file_path = Path(attachment.file_path)
            if file_path.exists():
                file_path.unlink()
        except Exception:
            pass  # Continue even if file deletion fails
        
        # Delete database record
        db.delete(attachment)
        db.commit()
        return True

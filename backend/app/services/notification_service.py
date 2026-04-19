"""
Notification service for managing user notifications
"""
from sqlalchemy.orm import Session
from typing import List, Optional
from app.models import Notification, User, Task, Sprint, Discussion
from app.schemas import NotificationCreate, NotificationResponse
from app.websockets import manager
from datetime import datetime

class NotificationService:
    """Service for managing notifications"""
    
    @staticmethod
    def create_notification(
        db: Session,
        user_id: int,
        message: str,
        notification_type: str = "info",
        project_id: Optional[int] = None
    ) -> Notification:
        """Create a new notification"""
        notification = Notification(
            user_id=user_id,
            message=message,
            type=notification_type
        )
        db.add(notification)
        db.commit()
        db.refresh(notification)
        
        # Send real-time notification via WebSocket if project_id is provided
        if project_id:
            notification_data = {
                "type": "notification",
                "data": {
                    "id": notification.id,
                    "user_id": notification.user_id,
                    "message": notification.message,
                    "type": notification.type,
                    "created_at": notification.created_at.isoformat(),
                    "is_read": notification.is_read
                }
            }
            # Broadcast to project members
            import asyncio
            asyncio.create_task(manager.broadcast_to_project(project_id, notification_data))
        
        return notification
    
    @staticmethod
    def get_user_notifications(
        db: Session,
        user_id: int,
        unread_only: bool = False
    ) -> List[Notification]:
        """Get notifications for a user"""
        query = db.query(Notification).filter(Notification.user_id == user_id)
        if unread_only:
            query = query.filter(Notification.is_read == False)
        return query.order_by(Notification.created_at.desc()).all()
    
    @staticmethod
    def mark_as_read(db: Session, notification_id: int, user_id: int) -> Optional[Notification]:
        """Mark a notification as read"""
        notification = db.query(Notification).filter(
            Notification.id == notification_id,
            Notification.user_id == user_id
        ).first()
        if notification:
            notification.is_read = True
            db.commit()
            db.refresh(notification)
        return notification
    
    @staticmethod
    def mark_all_as_read(db: Session, user_id: int) -> int:
        """Mark all notifications as read for a user"""
        count = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        ).update({"is_read": True})
        db.commit()
        return count
    
    @staticmethod
    def delete_notification(db: Session, notification_id: int, user_id: int) -> bool:
        """Delete a notification"""
        notification = db.query(Notification).filter(
            Notification.id == notification_id,
            Notification.user_id == user_id
        ).first()
        if notification:
            db.delete(notification)
            db.commit()
            return True
        return False
    
    @staticmethod
    def trigger_task_assignment_notification(db: Session, task_id: int, assignee_id: int):
        """Trigger notification when a task is assigned"""
        from app.models import Task
        task = db.query(Task).filter(Task.id == task_id).first()
        if task and task.assignee_id != task.project.created_by:  # Don't notify if self-assigned
            message = f"You have been assigned to task: {task.title}"
            NotificationService.create_notification(
                db=db,
                user_id=assignee_id,
                message=message,
                notification_type="task_assignment",
                project_id=task.project_id
            )
    
    @staticmethod
    def trigger_sprint_update_notification(db: Session, sprint_id: int, update_type: str):
        """Trigger notification when a sprint is updated"""
        from app.models import Sprint
        sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
        if sprint:
            # Get all project members
            project_members = [member.id for member in sprint.project.members]
            
            message = f"Sprint '{sprint.name}' has been {update_type}"
            NotificationService.create_notification(
                db=db,
                user_id=sprint.project.created_by,  # Notify project creator
                message=message,
                notification_type="sprint_update",
                project_id=sprint.project_id
            )
    
    @staticmethod
    def trigger_discussion_message_notification(db: Session, discussion_id: int, author_id: int):
        """Trigger notification when a new discussion is created"""
        from app.models import Discussion
        discussion = db.query(Discussion).filter(Discussion.id == discussion_id).first()
        if discussion:
            # Notify all project members except the author
            project_members = [member.id for member in discussion.project.members if member.id != author_id]
            
            message = f"New discussion: {discussion.title}"
            for member_id in project_members:
                NotificationService.create_notification(
                    db=db,
                    user_id=member_id,
                    message=message,
                    notification_type="message",
                    project_id=discussion.project_id
                )

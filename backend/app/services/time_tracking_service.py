"""
Time tracking service for managing task time logs
"""
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime, timedelta
from app.models import TimeLog, Task, User
from app.schemas import TimeLogCreate, TimeLogResponse, TimeLogUpdate

class TimeTrackingService:
    """Service for managing time tracking"""
    
    @staticmethod
    def start_timer(db: Session, task_id: int, user_id: int) -> TimeLog:
        """Start a timer for a task"""
        # Check if there's already an active timer for this user and task
        active_timer = db.query(TimeLog).filter(
            TimeLog.task_id == task_id,
            TimeLog.user_id == user_id,
            TimeLog.end_time.is_(None)
        ).first()
        
        if active_timer:
            raise ValueError("Timer is already running for this task")
        
        # Create new time log
        time_log = TimeLog(
            task_id=task_id,
            user_id=user_id,
            start_time=datetime.utcnow()
        )
        db.add(time_log)
        db.commit()
        db.refresh(time_log)
        
        return time_log
    
    @staticmethod
    def stop_timer(db: Session, task_id: int, user_id: int) -> Optional[TimeLog]:
        """Stop the active timer for a task"""
        # Find active timer
        active_timer = db.query(TimeLog).filter(
            TimeLog.task_id == task_id,
            TimeLog.user_id == user_id,
            TimeLog.end_time.is_(None)
        ).first()
        
        if not active_timer:
            return None
        
        # Calculate duration
        end_time = datetime.utcnow()
        duration_seconds = int((end_time - active_timer.start_time).total_seconds())
        
        # Update time log
        active_timer.end_time = end_time
        active_timer.duration_seconds = duration_seconds
        db.commit()
        db.refresh(active_timer)
        
        return active_timer
    
    @staticmethod
    def get_active_timer(db: Session, task_id: int, user_id: int) -> Optional[TimeLog]:
        """Get active timer for a task"""
        return db.query(TimeLog).filter(
            TimeLog.task_id == task_id,
            TimeLog.user_id == user_id,
            TimeLog.end_time.is_(None)
        ).first()
    
    @staticmethod
    def get_user_active_timers(db: Session, user_id: int) -> List[TimeLog]:
        """Get all active timers for a user"""
        return db.query(TimeLog).filter(
            TimeLog.user_id == user_id,
            TimeLog.end_time.is_(None)
        ).all()
    
    @staticmethod
    def get_task_time_logs(db: Session, task_id: int) -> List[TimeLog]:
        """Get all time logs for a task"""
        return db.query(TimeLog).filter(
            TimeLog.task_id == task_id
        ).order_by(TimeLog.start_time.desc()).all()
    
    @staticmethod
    def get_user_time_logs(db: Session, user_id: int, limit: int = 100) -> List[TimeLog]:
        """Get time logs for a user"""
        return db.query(TimeLog).filter(
            TimeLog.user_id == user_id
        ).order_by(TimeLog.start_time.desc()).limit(limit).all()
    
    @staticmethod
    def get_task_total_time(db: Session, task_id: int) -> int:
        """Get total time spent on a task in seconds"""
        result = db.query(TimeLog).filter(
            TimeLog.task_id == task_id,
            TimeLog.end_time.isnot(None)
        ).all()
        
        return sum(log.duration_seconds for log in result)
    
    @staticmethod
    def get_user_total_time(db: Session, user_id: int, days: int = 7) -> int:
        """Get total time spent by user in the last N days"""
        start_date = datetime.utcnow() - timedelta(days=days)
        
        result = db.query(TimeLog).filter(
            TimeLog.user_id == user_id,
            TimeLog.end_time.isnot(None),
            TimeLog.start_time >= start_date
        ).all()
        
        return sum(log.duration_seconds for log in result)
    
    @staticmethod
    def add_manual_time(db: Session, task_id: int, user_id: int, duration_seconds: int, 
                       start_time: Optional[datetime] = None, description: Optional[str] = None) -> TimeLog:
        """Add manual time entry"""
        if start_time is None:
            start_time = datetime.utcnow() - timedelta(seconds=duration_seconds)
        
        end_time = start_time + timedelta(seconds=duration_seconds)
        
        time_log = TimeLog(
            task_id=task_id,
            user_id=user_id,
            start_time=start_time,
            end_time=end_time,
            duration_seconds=duration_seconds
        )
        db.add(time_log)
        db.commit()
        db.refresh(time_log)
        
        return time_log
    
    @staticmethod
    def delete_time_log(db: Session, time_log_id: int, user_id: int) -> bool:
        """Delete a time log"""
        time_log = db.query(TimeLog).filter(
            TimeLog.id == time_log_id,
            TimeLog.user_id == user_id
        ).first()
        
        if not time_log:
            return False
        
        db.delete(time_log)
        db.commit()
        return True
    
    @staticmethod
    def format_duration(seconds: int) -> str:
        """Format duration in seconds to human readable format"""
        if seconds < 60:
            return f"{seconds}s"
        elif seconds < 3600:
            minutes = seconds // 60
            remaining_seconds = seconds % 60
            return f"{minutes}m {remaining_seconds}s"
        else:
            hours = seconds // 3600
            remaining_minutes = (seconds % 3600) // 60
            return f"{hours}h {remaining_minutes}m"

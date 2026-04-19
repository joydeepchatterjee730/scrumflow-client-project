"""
Time tracking routes
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.models import User
from app.routes.auth import get_current_user
from app.schemas import TimeLogResponse, TimerResponse
from app.services import TimeTrackingService
from app.services.pagination import PaginationParams, PaginatedResponse, paginate_query, create_paginated_response

router = APIRouter()

@router.post("/tasks/{task_id}/start", response_model=TimerResponse)
async def start_timer(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Start a timer for a task"""
    from app.models import Task
    
    # Check if task exists and user has access
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    # Check if user is project member
    is_member = any(member.id == current_user.id for member in task.project.members)
    if not is_member and task.project.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to track time for this task"
        )
    
    try:
        time_log = TimeTrackingService.start_timer(db, task_id, current_user.id)
        return TimerResponse(
            time_log_id=time_log.id,
            task_id=time_log.task_id,
            start_time=time_log.start_time,
            is_active=True
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.post("/tasks/{task_id}/stop", response_model=TimeLogResponse)
async def stop_timer(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Stop the active timer for a task"""
    time_log = TimeTrackingService.stop_timer(db, task_id, current_user.id)
    if not time_log:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active timer found for this task"
        )
    return TimeLogResponse.from_orm(time_log)

@router.get("/tasks/{task_id}/timer", response_model=Optional[TimerResponse])
async def get_active_timer(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get active timer for a task"""
    from app.models import Task
    
    # Check if task exists and user has access
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    # Check if user is project member
    is_member = any(member.id == current_user.id for member in task.project.members)
    if not is_member and task.project.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to view time for this task"
        )
    
    time_log = TimeTrackingService.get_active_timer(db, task_id, current_user.id)
    if not time_log:
        return None
    
    return TimerResponse(
        time_log_id=time_log.id,
        task_id=time_log.task_id,
        start_time=time_log.start_time,
        is_active=True,
        duration_seconds=time_log.duration_seconds
    )

@router.get("/active", response_model=List[TimerResponse])
async def get_user_active_timers(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all active timers for current user"""
    active_timers = TimeTrackingService.get_user_active_timers(db, current_user.id)
    
    response = []
    for time_log in active_timers:
        response.append(TimerResponse(
            time_log_id=time_log.id,
            task_id=time_log.task_id,
            start_time=time_log.start_time,
            is_active=True,
            duration_seconds=time_log.duration_seconds
        ))
    
    return response

@router.get("/tasks/{task_id}/logs", response_model=List[TimeLogResponse])
async def get_task_time_logs(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all time logs for a task"""
    from app.models import Task
    
    # Check if task exists and user has access
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    # Check if user is project member
    is_member = any(member.id == current_user.id for member in task.project.members)
    if not is_member and task.project.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to view time for this task"
        )
    
    time_logs = TimeTrackingService.get_task_time_logs(db, task_id)
    return [TimeLogResponse.from_orm(log) for log in time_logs]

@router.get("/user/logs", response_model=List[TimeLogResponse])
async def get_user_time_logs(
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get time logs for current user"""
    time_logs = TimeTrackingService.get_user_time_logs(db, current_user.id, limit)
    return [TimeLogResponse.from_orm(log) for log in time_logs]

@router.get("/tasks/{task_id}/total")
async def get_task_total_time(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get total time spent on a task"""
    from app.models import Task
    
    # Check if task exists and user has access
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )
    
    # Check if user is project member
    is_member = any(member.id == current_user.id for member in task.project.members)
    if not is_member and task.project.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to view time for this task"
        )
    
    total_seconds = TimeTrackingService.get_task_total_time(db, task_id)
    formatted_duration = TimeTrackingService.format_duration(total_seconds)
    
    return {
        "task_id": task_id,
        "total_seconds": total_seconds,
        "formatted_duration": formatted_duration
    }

@router.get("/user/total")
async def get_user_total_time(
    days: int = 7,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get total time spent by user in the last N days"""
    total_seconds = TimeTrackingService.get_user_total_time(db, current_user.id, days)
    formatted_duration = TimeTrackingService.format_duration(total_seconds)
    
    return {
        "user_id": current_user.id,
        "days": days,
        "total_seconds": total_seconds,
        "formatted_duration": formatted_duration
    }

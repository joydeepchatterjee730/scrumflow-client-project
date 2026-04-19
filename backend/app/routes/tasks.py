"""
Task CRUD routes
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from fastapi.encoders import jsonable_encoder

from app.database import get_db
from app.models import User, Task, Project
from app.schemas import TaskCreate, TaskResponse, TaskUpdate, TaskFilter
from app.routes.auth import get_current_user
from app.websockets import manager
from app.services import NotificationService
from app.services.pagination import PaginationParams, PaginatedResponse, paginate_query, create_paginated_response

router = APIRouter()

@router.post("/", response_model=TaskResponse)
async def create_task(
    task: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new task"""
    # Verify project exists
    project = db.query(Project).filter(Project.id == task.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_task = Task(
        project_id=task.project_id,
        sprint_id=task.sprint_id,
        title=task.title,
        description=task.description,
        status=task.status,
        priority=task.priority,
        assignee_id=task.assignee_id
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    
    # Trigger notification if task is assigned
    if db_task.assignee_id and db_task.assignee_id != current_user.id:
        NotificationService.trigger_task_assignment_notification(db, db_task.id, db_task.assignee_id)
    
    # Broadcast to websocket
    await manager.broadcast_to_project(
        project.id, 
        {"event": "task_created", "data": jsonable_encoder(TaskResponse.from_orm(db_task))}
    )
    
    return TaskResponse.from_orm(db_task)

@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get task details"""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Check authorization
    project = task.project
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return TaskResponse.from_orm(task)

@router.put("/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: int,
    task_data: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update task"""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Check authorization
    project = task.project
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Track assignment change for notification
    old_assignee_id = task.assignee_id
    
    # Update fields
    if task_data.title:
        task.title = task_data.title
    if task_data.description is not None:
        task.description = task_data.description
    if task_data.status:
        task.status = task_data.status
    if task_data.priority:
        task.priority = task_data.priority
    if task_data.sprint_id is not None:
        task.sprint_id = task_data.sprint_id
    if task_data.assignee_id is not None:
        task.assignee_id = task_data.assignee_id
    
    db.commit()
    db.refresh(task)
    
    # Trigger notification if task was assigned to someone new
    if task_data.assignee_id is not None and task_data.assignee_id != old_assignee_id and task_data.assignee_id != current_user.id:
        NotificationService.trigger_task_assignment_notification(db, task.id, task_data.assignee_id)
    
    # Broadcast to websocket
    await manager.broadcast_to_project(
        project.id, 
        {"event": "task_updated", "data": jsonable_encoder(TaskResponse.from_orm(task))}
    )
    
    return TaskResponse.from_orm(task)

@router.delete("/{task_id}")
async def delete_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete task"""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Check authorization - only creator of project or admin
    project = task.project
    if project.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db.delete(task)
    db.commit()
    return {"message": "Task deleted"}

@router.get("/project/{project_id}", response_model=PaginatedResponse[TaskResponse])
async def list_project_tasks(
    project_id: int,
    pagination: PaginationParams = Depends(),
    filters: Optional[TaskFilter] = Depends(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all tasks for a project with pagination and filtering"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    query = db.query(Task).filter(Task.project_id == project_id)
    
    # Apply filters
    if filters:
        if filters.status:
            query = query.filter(Task.status == filters.status)
        if filters.priority:
            query = query.filter(Task.priority == filters.priority)
        if filters.assignee_id:
            query = query.filter(Task.assignee_id == filters.assignee_id)
        if filters.sprint_id:
            query = query.filter(Task.sprint_id == filters.sprint_id)
    
    # Apply pagination
    paginated_query, pagination_info = paginate_query(query, pagination)
    tasks = paginated_query.all()
    
    return create_paginated_response(tasks, pagination_info)

@router.get("/sprint/{sprint_id}", response_model=PaginatedResponse[TaskResponse])
async def list_sprint_tasks(
    sprint_id: int,
    pagination: PaginationParams = Depends(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all tasks in a sprint with pagination"""
    from app.models import Sprint
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    project = sprint.project
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    query = db.query(Task).filter(Task.sprint_id == sprint_id)
    
    # Apply pagination
    paginated_query, pagination_info = paginate_query(query, pagination)
    tasks = paginated_query.all()
    
    return create_paginated_response(tasks, pagination_info)

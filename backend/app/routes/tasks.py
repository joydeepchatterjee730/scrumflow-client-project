"""
Task CRUD routes
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import User, Task, Project
from app.schemas import TaskCreate, TaskResponse, TaskUpdate
from app.routes.auth import get_current_user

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

@router.get("/project/{project_id}", response_model=List[TaskResponse])
async def list_project_tasks(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all tasks for a project"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    tasks = db.query(Task).filter(Task.project_id == project_id).all()
    return [TaskResponse.from_orm(t) for t in tasks]

@router.get("/sprint/{sprint_id}", response_model=List[TaskResponse])
async def list_sprint_tasks(
    sprint_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all tasks in a sprint"""
    from app.models import Sprint
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    project = sprint.project
    if project.created_by != current_user.id and current_user not in project.members:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    tasks = db.query(Task).filter(Task.sprint_id == sprint_id).all()
    return [TaskResponse.from_orm(t) for t in tasks]

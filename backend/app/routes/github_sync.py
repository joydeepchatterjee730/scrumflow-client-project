"""
GitHub Sync routes - webhook endpoint and repository management
"""
from fastapi import APIRouter, Depends, HTTPException, Request, BackgroundTasks
from sqlalchemy.orm import Session
from typing import Dict, Any
import json
from datetime import datetime

from app.database import get_db
from app.models import User, Project
from app.models_github import GitHubRepository, CommitLog, FileChange, SyncHistory
from app.routes.auth import get_current_user
from app.services.github_sync import GitHubSyncService
from app.websockets import manager

router = APIRouter()

@router.post("/webhook")
async def github_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """Handle GitHub webhook events"""
    # Get signature
    signature = request.headers.get("X-Hub-Signature-256", "")
    
    # Get event type
    event_type = request.headers.get("X-GitHub-Event", "")
    
    # Read payload
    body = await request.body()
    
    try:
        payload = json.loads(body)
        
        # Handle push events
        if event_type == "push":
            # Find repository from webhook
            repo_data = payload.get("repository", {})
            repo_full_name = repo_data.get("full_name", "")
            
            if not repo_full_name:
                return {"status": "error", "message": "No repository information"}
            
            # Find connected repository
            repository = db.query(GitHubRepository).filter(
                GitHubRepository.repository_name == repo_full_name,
                GitHubRepository.is_active == True
            ).first()
            
            if not repository:
                return {"status": "error", "message": "Repository not connected"}
            
            # Verify signature
            github_service = GitHubSyncService()
            if not github_service.verify_webhook_signature(body, signature, repository.webhook_secret):
                return {"status": "error", "message": "Invalid signature"}
            
            # Process webhook event in background
            background_tasks.add_task(
                process_github_webhook,
                event_type,
                payload,
                repository.id,
                db
            )
            
            return {"status": "received", "event": event_type}
        
        else:
            return {"status": "ignored", "message": f"Event type {event_type} not handled"}
            
    except json.JSONDecodeError:
        return {"status": "error", "message": "Invalid JSON payload"}
    except Exception as e:
        return {"status": "error", "message": f"Webhook processing error: {str(e)}"}

async def process_github_webhook(
    event_type: str,
    payload: dict,
    repository_id: int,
    db: Session
):
    """Process GitHub webhook events"""
    try:
        github_service = GitHubSyncService()
        result = github_service.process_push_event(payload, db)
        
        if result.get("success"):
            # Broadcast to WebSocket
            await manager.broadcast_to_project(
                repository_id,
                {
                    "type": "github_sync",
                    "event": "push_processed",
                    "data": {
                        "commits_processed": result.get("commits_processed", 0),
                        "files_processed": result.get("files_processed", 0),
                        "timestamp": datetime.utcnow().isoformat()
                    }
                }
            )
        
    except Exception as e:
        print(f"Error processing webhook: {str(e)}")

# Repository Connection Management
@router.post("/connect")
async def connect_repository(
    repo_data: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Connect a GitHub repository to a project"""
    project_id = repo_data.get("project_id")
    repository_url = repo_data.get("repository_url")
    access_token = repo_data.get("access_token")
    
    # Verify project access
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check permissions
    is_member = any(member.id == current_user.id for member in project.members)
    if not is_member and project.created_by != current_user.id and current_user.role not in ["admin", "product_owner", "scrum_master"]:
        raise HTTPException(status_code=403, detail="Not authorized to connect repositories")
    
    # Parse and validate repository
    github_service = GitHubSyncService(access_token)
    
    try:
        parsed = github_service.parse_repository_url(repository_url)
        repo_info = github_service.get_repository_info(parsed["owner"], parsed["repo"])
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid repository: {str(e)}")
    
    # Check if already connected
    existing = db.query(GitHubRepository).filter(
        GitHubRepository.project_id == project_id
    ).first()
    
    if existing:
        # Update existing connection
        existing.repository_url = repository_url
        existing.repository_name = parsed["owner"] + "/" + parsed["repo"]
        existing.owner = parsed["owner"]
        existing.access_token = access_token
        existing.is_active = True
        db.commit()
        db.refresh(existing)
        return {"message": "Repository connected successfully", "repository": existing}
    
    # Create new connection
    webhook_secret = f"scrumflow-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
    
    connected_repo = GitHubRepository(
        project_id=project_id,
        repository_url=repository_url,
        repository_name=parsed["owner"] + "/" + parsed["repo"],
        owner=parsed["owner"],
        branch=repo_info.get("default_branch", "main"),
        access_token=access_token,
        webhook_secret=webhook_secret,
        is_active=True
    )
    db.add(connected_repo)
    db.commit()
    db.refresh(connected_repo)
    
    # Create webhook (optional - would need webhook URL)
    # webhook_url = "https://your-domain.com/api/github/webhook"
    # webhook_result = github_service.create_webhook(parsed["owner"], parsed["repo"], webhook_url, webhook_secret)
    
    return {"message": "Repository connected successfully", "repository": connected_repo}

@router.get("/project/{project_id}")
async def get_project_repository(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get connected repository for a project"""
    # Verify project access
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check permissions
    is_member = any(member.id == current_user.id for member in project.members)
    if not is_member and project.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    repo = db.query(GitHubRepository).filter(
        GitHubRepository.project_id == project_id,
        GitHubRepository.is_active == True
    ).first()
    
    if not repo:
        raise HTTPException(status_code=404, detail="No repository connected")
    
    return {
        "id": repo.id,
        "repository_url": repo.repository_url,
        "repository_name": repo.repository_name,
        "owner": repo.owner,
        "branch": repo.branch,
        "last_sync": repo.last_sync,
        "is_active": repo.is_active
    }

# Live Engineering Workspace Data
@router.get("/workspace/{project_id}")
async def get_workspace_data(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get workspace data based on user role"""
    # Verify project access
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check permissions
    is_member = any(member.id == current_user.id for member in project.members)
    if not is_member and project.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    repo = db.query(GitHubRepository).filter(
        GitHubRepository.project_id == project_id,
        GitHubRepository.is_active == True
    ).first()
    
    if not repo:
        raise HTTPException(status_code=404, detail="No repository connected")
    
    github_service = GitHubSyncService(repo.access_token)
    
    # Get data based on user role
    if current_user.role == "developer":
        # Full view for developers
        recent_commits = github_service.get_recent_commits(repo.id, db, limit=50)
        recent_changes = github_service.get_recent_file_changes(repo.id, db, limit=100)
        commit_frequency = github_service.get_commit_frequency_data(repo.id, db)
        stats = github_service.get_repository_stats(repo.id, db)
        latest_contributor = github_service.get_latest_contributor(repo.id, db)
        
        return {
            "view": "full",
            "repository": {
                "name": repo.repository_name,
                "owner": repo.owner,
                "branch": repo.branch,
                "last_sync": repo.last_sync.isoformat() if repo.last_sync else None
            },
            "recent_commits": recent_commits,
            "recent_changes": recent_changes,
            "commit_frequency": commit_frequency,
            "stats": stats,
            "latest_contributor": latest_contributor
        }
    
    elif current_user.role == "scrum_master":
        # Read-only view for scrum masters
        recent_commits = github_service.get_recent_commits(repo.id, db, limit=20)
        commit_frequency = github_service.get_commit_frequency_data(repo.id, db)
        stats = github_service.get_repository_stats(repo.id, db)
        latest_contributor = github_service.get_latest_contributor(repo.id, db)
        
        return {
            "view": "readonly",
            "repository": {
                "name": repo.repository_name,
                "owner": repo.owner,
                "branch": repo.branch,
                "last_sync": repo.last_sync.isoformat() if repo.last_sync else None
            },
            "recent_commits": recent_commits,
            "commit_frequency": commit_frequency,
            "stats": stats,
            "latest_contributor": latest_contributor
        }
    
    elif current_user.role == "product_owner":
        # Summary view for product owners
        stats = github_service.get_repository_stats(repo.id, db)
        latest_contributor = github_service.get_latest_contributor(repo.id, db)
        
        return {
            "view": "summary",
            "repository": {
                "name": repo.repository_name,
                "owner": repo.owner,
                "branch": repo.branch,
                "last_sync": repo.last_sync.isoformat() if repo.last_sync else None
            },
            "stats": stats,
            "latest_contributor": latest_contributor
        }
    
    else:
        raise HTTPException(status_code=403, detail="Invalid role for workspace access")

@router.get("/commits/{project_id}")
async def get_project_commits(
    project_id: int,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get recent commits for a project"""
    # Verify project access
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check permissions
    is_member = any(member.id == current_user.id for member in project.members)
    if not is_member and project.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    repo = db.query(GitHubRepository).filter(
        GitHubRepository.project_id == project_id,
        GitHubRepository.is_active == True
    ).first()
    
    if not repo:
        raise HTTPException(status_code=404, detail="No repository connected")
    
    github_service = GitHubSyncService(repo.access_token)
    commits = github_service.get_recent_commits(repo.id, db, limit=limit)
    
    return {"commits": commits}

@router.get("/files/{project_id}")
async def get_project_file_changes(
    project_id: int,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get recent file changes for a project"""
    # Verify project access
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check permissions (only for developers)
    if current_user.role != "developer":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    is_member = any(member.id == current_user.id for member in project.members)
    if not is_member and project.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    repo = db.query(GitHubRepository).filter(
        GitHubRepository.project_id == project_id,
        GitHubRepository.is_active == True
    ).first()
    
    if not repo:
        raise HTTPException(status_code=404, detail="No repository connected")
    
    github_service = GitHubSyncService(repo.access_token)
    changes = github_service.get_recent_file_changes(repo.id, db, limit=limit)
    
    return {"file_changes": changes}

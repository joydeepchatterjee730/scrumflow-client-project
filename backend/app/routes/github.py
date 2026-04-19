"""
GitHub integration routes - webhooks and workspace management
"""
from fastapi import APIRouter, Depends, HTTPException, status, Request, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List, Optional
import hmac
import hashlib
import json
from datetime import datetime, timedelta

from app.database import get_db
from app.models import User, Project, ConnectedRepository, Commit, FileChange, ArchitectureSnapshot, ProjectMetric
from app.routes.auth import get_current_user
from app.schemas import (
    ConnectedRepositoryCreate, 
    ConnectedRepositoryResponse,
    CommitResponse,
    FileChangeResponse,
    ArchitectureSnapshotResponse,
    ProjectMetricResponse
)
from app.services import GitHubService
from app.websockets import manager

router = APIRouter()

def verify_github_signature(payload: bytes, signature: str, secret: str) -> bool:
    """Verify GitHub webhook signature"""
    if not secret:
        return False
    
    expected_signature = hmac.new(
        secret.encode('utf-8'),
        payload,
        hashlib.sha256
    ).hexdigest()
    
    return hmac.compare_digest(f"sha256={expected_signature}", signature)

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
    
    # Find repository from webhook
    try:
        payload = json.loads(body)
        
        # Extract repository info
        repo_data = payload.get("repository", {})
        repo_full_name = repo_data.get("full_name", "")
        
        if not repo_full_name:
            return {"status": "error", "message": "No repository information"}
        
        # Find connected repository
        connected_repo = db.query(ConnectedRepository).filter(
            ConnectedRepository.repository_name == repo_full_name,
            ConnectedRepository.is_active == True
        ).first()
        
        if not connected_repo:
            return {"status": "error", "message": "Repository not connected"}
        
        # Verify signature
        if not verify_github_signature(body, signature, connected_repo.webhook_secret):
            return {"status": "error", "message": "Invalid signature"}
        
        # Process webhook event in background
        background_tasks.add_task(
            process_github_webhook,
            event_type,
            payload,
            connected_repo.id,
            db
        )
        
        return {"status": "received", "event": event_type}
        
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
        if event_type == "push":
            await handle_push_event(payload, repository_id, db)
        elif event_type == "pull_request":
            await handle_pull_request_event(payload, repository_id, db)
        elif event_type == "issues":
            await handle_issues_event(payload, repository_id, db)
            
        # Broadcast to WebSocket
        await manager.broadcast_to_project(
            repository_id,
            {
                "type": "github_webhook",
                "event": event_type,
                "data": payload,
                "timestamp": datetime.utcnow().isoformat()
            }
        )
        
    except Exception as e:
        print(f"Error processing webhook: {str(e)}")

async def handle_push_event(payload: dict, repository_id: int, db: Session):
    """Handle push events"""
    try:
        repo = db.query(ConnectedRepository).filter(ConnectedRepository.id == repository_id).first()
        if not repo:
            return
        
        # Get repository info
        repo_data = payload.get("repository", {})
        owner = repo_data.get("owner", {}).get("login", "")
        repo_name = repo_data.get("name", "")
        branch = payload.get("ref", "").replace("refs/heads/", "")
        
        # Get commits from payload
        commits_data = payload.get("commits", [])
        
        # Process each commit
        for commit_data in commits_data:
            # Create commit record
            commit = Commit(
                repository_id=repository_id,
                commit_hash=commit_data.get("id", ""),
                author_name=commit_data.get("author", {}).get("name", ""),
                author_email=commit_data.get("author", {}).get("email", ""),
                message=commit_data.get("message", ""),
                commit_date=datetime.fromisoformat(
                    commit_data.get("timestamp", "").replace("Z", "+00:00")
                ),
                additions=commit_data.get("added", []).count(lambda x: x is not None),
                deletions=commit_data.get("removed", []).count(lambda x: x is not None),
                changed_files=len(commit_data.get("modified", [])) + len(commit_data.get("added", [])) + len(commit_data.get("removed", [])),
                branch=branch
            )
            db.add(commit)
            db.commit()
            db.refresh(commit)
            
            # Process file changes
            added_files = commit_data.get("added", [])
            modified_files = commit_data.get("modified", [])
            removed_files = commit_data.get("removed", [])
            
            for file_path in added_files:
                file_change = FileChange(
                    repository_id=repository_id,
                    commit_id=commit.id,
                    file_path=file_path,
                    file_name=file_path.split("/")[-1],
                    change_type="added",
                    programming_language=detect_file_language(file_path)
                )
                db.add(file_change)
            
            for file_path in modified_files:
                file_change = FileChange(
                    repository_id=repository_id,
                    commit_id=commit.id,
                    file_path=file_path,
                    file_name=file_path.split("/")[-1],
                    change_type="modified",
                    programming_language=detect_file_language(file_path)
                )
                db.add(file_change)
            
            for file_path in removed_files:
                file_change = FileChange(
                    repository_id=repository_id,
                    commit_id=commit.id,
                    file_path=file_path,
                    file_name=file_path.split("/")[-1],
                    change_type="deleted",
                    programming_language=detect_file_language(file_path)
                )
                db.add(file_change)
        
        db.commit()
        
        # Update repository last sync
        repo.last_sync = datetime.utcnow()
        db.commit()
        
        # Trigger architecture analysis
        await analyze_repository_architecture(owner, repo_name, branch, repository_id, db)
        
        # Calculate and store metrics
        await calculate_project_metrics(repository_id, db)
        
    except Exception as e:
        print(f"Error handling push event: {str(e)}")

def detect_file_language(file_path: str) -> Optional[str]:
    """Detect programming language from file path"""
    language_map = {
        '.py': 'Python',
        '.js': 'JavaScript',
        '.ts': 'TypeScript',
        '.jsx': 'JavaScript',
        '.tsx': 'TypeScript',
        '.java': 'Java',
        '.cpp': 'C++',
        '.c': 'C',
        '.cs': 'C#',
        '.php': 'PHP',
        '.rb': 'Ruby',
        '.go': 'Go',
        '.rs': 'Rust',
        '.swift': 'Swift',
        '.kt': 'Kotlin',
        '.html': 'HTML',
        '.css': 'CSS',
        '.scss': 'SCSS',
        '.sass': 'Sass',
        '.sql': 'SQL',
        '.json': 'JSON',
        '.xml': 'XML',
        '.yaml': 'YAML',
        '.yml': 'YAML',
        '.md': 'Markdown',
        '.vue': 'Vue',
        '.svelte': 'Svelte'
    }
    
    parts = file_path.split('.')
    if len(parts) > 1:
        ext = '.' + parts[-1].lower()
        return language_map.get(ext)
    
    return None

async def analyze_repository_architecture(owner: str, repo_name: str, branch: str, repository_id: int, db: Session):
    """Analyze repository architecture and create snapshot"""
    try:
        github_service = GitHubService()
        analysis = github_service.analyze_architecture(owner, repo_name, branch)
        
        # Get latest commit hash
        latest_commit = db.query(Commit).filter(
            Commit.repository_id == repository_id
        ).order_by(Commit.commit_date.desc()).first()
        
        if latest_commit:
            # Create architecture snapshot
            snapshot = ArchitectureSnapshot(
                project_id=db.query(ConnectedRepository).filter(
                    ConnectedRepository.id == repository_id
                ).first().project_id,
                repository_id=repository_id,
                commit_hash=latest_commit.commit_hash,
                snapshot_data=analysis,
                tech_stack=analysis.get("tech_stack", [])
            )
            db.add(snapshot)
            db.commit()
            
    except Exception as e:
        print(f"Error analyzing architecture: {str(e)}")

async def calculate_project_metrics(repository_id: int, db: Session):
    """Calculate and store project metrics"""
    try:
        repo = db.query(ConnectedRepository).filter(ConnectedRepository.id == repository_id).first()
        if not repo:
            return
        
        # Get commits from last 30 days
        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        recent_commits = db.query(Commit).filter(
            Commit.repository_id == repository_id,
            Commit.commit_date >= thirty_days_ago
        ).all()
        
        # Calculate metrics
        total_commits = db.query(Commit).filter(Commit.repository_id == repository_id).count()
        total_contributors = db.query(Commit.author_email).filter(
            Commit.repository_id == repository_id
        ).distinct().count()
        
        # Store metrics
        metrics = [
            ProjectMetric(
                repository_id=repository_id,
                project_id=repo.project_id,
                metric_type="total_commits",
                metric_value=float(total_commits),
                metric_data={"calculated_at": datetime.utcnow().isoformat()}
            ),
            ProjectMetric(
                repository_id=repository_id,
                project_id=repo.project_id,
                metric_type="total_contributors",
                metric_value=float(total_contributors),
                metric_data={"calculated_at": datetime.utcnow().isoformat()}
            ),
            ProjectMetric(
                repository_id=repository_id,
                project_id=repo.project_id,
                metric_type="recent_commits_30d",
                metric_value=float(len(recent_commits)),
                metric_data={"calculated_at": datetime.utcnow().isoformat()}
            )
        ]
        
        for metric in metrics:
            db.add(metric)
        
        db.commit()
        
    except Exception as e:
        print(f"Error calculating metrics: {str(e)}")

# Repository Connection Management
@router.post("/connect", response_model=ConnectedRepositoryResponse)
async def connect_repository(
    repo_data: ConnectedRepositoryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Connect a GitHub repository to a project"""
    # Verify project access
    project = db.query(Project).filter(Project.id == repo_data.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check permissions
    if project.created_by != current_user.id and current_user.role not in ["admin", "product_owner", "scrum_master"]:
        raise HTTPException(status_code=403, detail="Not authorized to connect repositories")
    
    # Validate repository
    github_service = GitHubService()
    validation = github_service.validate_repository(
        repo_data.repository_url, 
        repo_data.access_token
    )
    
    if not validation.get("valid"):
        raise HTTPException(status_code=400, detail=validation.get("error", "Invalid repository"))
    
    # Check if already connected
    existing = db.query(ConnectedRepository).filter(
        ConnectedRepository.project_id == repo_data.project_id
    ).first()
    
    if existing:
        # Update existing connection
        existing.repository_url = repo_data.repository_url
        existing.repository_name = validation["repo"]
        existing.owner = validation["owner"]
        existing.access_token = repo_data.access_token
        existing.webhook_secret = repo_data.webhook_secret
        existing.is_active = True
        db.commit()
        db.refresh(existing)
        return ConnectedRepositoryResponse.from_orm(existing)
    
    # Create new connection
    connected_repo = ConnectedRepository(
        project_id=repo_data.project_id,
        repository_url=repo_data.repository_url,
        repository_name=validation["repo"],
        owner=validation["owner"],
        branch=validation.get("default_branch", "main"),
        access_token=repo_data.access_token,
        webhook_secret=repo_data.webhook_secret,
        is_active=True
    )
    db.add(connected_repo)
    db.commit()
    db.refresh(connected_repo)
    
    # Create webhook
    webhook_url = f"https://your-domain.com/api/github/webhook"  # Update with actual domain
    webhook_result = github_service.create_webhook(
        validation["owner"],
        validation["repo"],
        webhook_url,
        repo_data.webhook_secret
    )
    
    if not webhook_result.get("success"):
        # Clean up if webhook creation fails
        db.delete(connected_repo)
        db.commit()
        raise HTTPException(status_code=400, detail=f"Failed to create webhook: {webhook_result.get('error')}")
    
    return ConnectedRepositoryResponse.from_orm(connected_repo)

@router.get("/project/{project_id}", response_model=ConnectedRepositoryResponse)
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
    
    repo = db.query(ConnectedRepository).filter(
        ConnectedRepository.project_id == project_id,
        ConnectedRepository.is_active == True
    ).first()
    
    if not repo:
        raise HTTPException(status_code=404, detail="No repository connected")
    
    return ConnectedRepositoryResponse.from_orm(repo)

# Workspace Data Endpoints
@router.get("/workspace/{project_id}")
async def get_workspace_data(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get comprehensive workspace data for a project"""
    # Verify project access
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check permissions
    is_member = any(member.id == current_user.id for member in project.members)
    if not is_member and project.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    repo = db.query(ConnectedRepository).filter(
        ConnectedRepository.project_id == project_id,
        ConnectedRepository.is_active == True
    ).first()
    
    if not repo:
        return {"error": "No repository connected"}
    
    # Get recent commits
    recent_commits = db.query(Commit).filter(
        Commit.repository_id == repo.id
    ).order_by(Commit.commit_date.desc()).limit(50).all()
    
    # Get latest architecture snapshot
    latest_snapshot = db.query(ArchitectureSnapshot).filter(
        ArchitectureSnapshot.repository_id == repo.id
    ).order_by(ArchitectureSnapshot.created_at.desc()).first()
    
    # Get metrics
    metrics = db.query(ProjectMetric).filter(
        ProjectMetric.repository_id == repo.id
    ).order_by(ProjectMetric.recorded_at.desc()).limit(20).all()
    
    # Get recent file changes
    recent_changes = db.query(FileChange).filter(
        FileChange.repository_id == repo.id
    ).order_by(FileChange.id.desc()).limit(100).all()
    
    return {
        "project": {
            "id": project.id,
            "name": project.name,
            "description": project.description
        },
        "repository": ConnectedRepositoryResponse.from_orm(repo),
        "commits": [CommitResponse.from_orm(commit) for commit in recent_commits],
        "architecture": ArchitectureSnapshotResponse.from_orm(latest_snapshot) if latest_snapshot else None,
        "metrics": [ProjectMetricResponse.from_orm(metric) for metric in metrics],
        "recent_changes": [FileChangeResponse.from_orm(change) for change in recent_changes],
        "user_role": current_user.role
    }

@router.get("/metrics/{project_id}")
async def get_project_metrics(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get detailed metrics for a project"""
    # Verify project access
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check permissions
    is_member = any(member.id == current_user.id for member in project.members)
    if not is_member and project.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    repo = db.query(ConnectedRepository).filter(
        ConnectedRepository.project_id == project_id,
        ConnectedRepository.is_active == True
    ).first()
    
    if not repo:
        return {"error": "No repository connected"}
    
    # Get all metrics
    metrics = db.query(ProjectMetric).filter(
        ProjectMetric.repository_id == repo.id
    ).order_by(ProjectMetric.recorded_at.desc()).all()
    
    # Group metrics by type
    grouped_metrics = {}
    for metric in metrics:
        if metric.metric_type not in grouped_metrics:
            grouped_metrics[metric.metric_type] = []
        grouped_metrics[metric.metric_type].append({
            "value": metric.metric_value,
            "data": metric.metric_data,
            "recorded_at": metric.recorded_at.isoformat()
        })
    
    return {
        "project_id": project_id,
        "repository": ConnectedRepositoryResponse.from_orm(repo),
        "metrics": grouped_metrics,
        "calculated_at": datetime.utcnow().isoformat()
    }

@router.get("/files/{project_id}")
async def get_project_files(
    project_id: int,
    path: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get file tree structure for a project"""
    # Verify project access
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check permissions
    is_member = any(member.id == current_user.id for member in project.members)
    if not is_member and project.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    repo = db.query(ConnectedRepository).filter(
        ConnectedRepository.project_id == project_id,
        ConnectedRepository.is_active == True
    ).first()
    
    if not repo:
        return {"error": "No repository connected"}
    
    # Get file tree from GitHub
    github_service = GitHubService(repo.access_token)
    tree_data = github_service.get_repository_tree(repo.owner, repo.repository_name, repo.branch)
    
    return {
        "project_id": project_id,
        "repository": ConnectedRepositoryResponse.from_orm(repo),
        "tree": tree_data,
        "requested_path": path,
        "retrieved_at": datetime.utcnow().isoformat()
    }

"""
Workspace API Routes - Premium Live Engineering Workspace
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta

from app.database import get_db
from app.models import User, Project
from app.models_github import GitHubRepository, CommitLog, FileChange, SyncHistory
from app.routes.auth import get_current_user
from app.services.github_integration import github_integration

router = APIRouter()

@router.get("/{project_id}")
async def get_workspace_data(
    project_id: int,
    branch: Optional[str] = Query(None),
    filter: Optional[str] = Query("7d"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get comprehensive workspace data for Live Engineering Workspace"""
    try:
        # Verify project access
        project = db.query(Project).filter(Project.id == project_id).first()
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        
        # Check permissions
        is_member = any(member.id == current_user.id for member in project.members)
        if not is_member and project.created_by != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized")
        
        # Get GitHub repository
        repo = db.query(GitHubRepository).filter(
            GitHubRepository.project_id == project_id,
            GitHubRepository.is_active == True
        ).first()
        
        if not repo:
            # Return mock data for demonstration
            return get_mock_workspace_data(project_id, current_user.role)
        
        # Get real data from GitHub and database
        workspace_data = await build_workspace_data(repo, branch, filter, db, current_user.role)
        
        return workspace_data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get workspace data: {str(e)}")

async def build_workspace_data(
    repo: GitHubRepository,
    branch: Optional[str],
    filter: str,
    db: Session,
    user_role: str
) -> Dict[str, Any]:
    """Build comprehensive workspace data"""
    
    # Parse filter
    days = 7
    if filter == "30d":
        days = 30
    elif filter == "90d":
        days = 90
    
    since_date = datetime.utcnow() - timedelta(days=days)
    
    # Get repository info
    try:
        repo_info = github_integration.get_repository_info()
    except:
        repo_info = {
            "name": repo.repository_name,
            "default_branch": repo.branch,
            "language": "Unknown",
            "stargazers_count": 0,
            "forks_count": 0
        }
    
    # Get commits
    commits = db.query(CommitLog).filter(
        CommitLog.repository_id == repo.id,
        CommitLog.commit_timestamp >= since_date
    ).order_by(CommitLog.commit_timestamp.desc()).limit(50).all()
    
    # Get file changes
    file_changes = db.query(FileChange).filter(
        FileChange.repository_id == repo.id,
        FileChange.commit_id.in_([c.id for c in commits])
    ).order_by(FileChange.id.desc()).limit(100).all()
    
    # Calculate KPI metrics
    kpi_metrics = calculate_kpi_metrics(commits, file_changes, days, db, repo.id)
    
    # Get commit analytics
    commit_analytics = get_commit_analytics(commits, days, db, repo.id)
    
    # Get codebase structure
    codebase_structure = get_codebase_structure(file_changes)
    
    # Get architecture diagrams
    architecture_diagrams = get_architecture_diagrams()
    
    # Get tech stack
    tech_stack = get_tech_stack()
    
    # Get changed files
    changed_files = get_recent_changed_files(file_changes)
    
    # Get UI previews
    ui_previews = get_ui_previews()
    
    # Get notifications
    notifications = get_notifications(db, repo.id)
    
    return {
        "project": {
            "id": repo.project_id,
            "name": "ScrumFlow Platform",
            "description": "Agile project management with GitHub integration"
        },
        "repository": {
            "name": repo.repository_name,
            "owner": repo.owner,
            "branch": branch or repo.branch,
            "last_sync": repo.last_sync.isoformat() if repo.last_sync else None,
            "default_branch": repo_info.get("default_branch", "main"),
            "language": repo_info.get("language", "Unknown"),
            "stars": repo_info.get("stargazers_count", 0),
            "forks": repo_info.get("forks_count", 0)
        },
        "kpi_metrics": kpi_metrics,
        "recent_commits": [
            {
                "id": commit.id,
                "commit_hash": commit.commit_hash,
                "author_name": commit.author_name,
                "author_email": commit.author_email,
                "message": commit.message,
                "commit_timestamp": commit.commit_timestamp.isoformat(),
                "additions": commit.additions,
                "deletions": commit.deletions,
                "changed_files": commit.changed_files,
                "branch": commit.branch
            }
            for commit in commits[:20]
        ],
        "commit_analytics": commit_analytics,
        "codebase_structure": codebase_structure,
        "architecture_diagrams": architecture_diagrams,
        "tech_stack": tech_stack,
        "changed_files": changed_files,
        "ui_previews": ui_previews,
        "notifications": notifications,
        "user_role": user_role
    }

def calculate_kpi_metrics(commits: List[CommitLog], file_changes: List[FileChange], days: int, db: Session, repo_id: int) -> Dict[str, Any]:
    """Calculate KPI metrics"""
    
    # Total commits this week
    week_ago = datetime.utcnow() - timedelta(days=7)
    total_commits_week = len([c for c in commits if c.commit_timestamp >= week_ago])
    
    # Active contributors
    active_contributors = len(set(c.author_email for c in commits if c.commit_timestamp >= week_ago))
    
    # Files changed
    files_changed = len(set(fc.file_path for fc in file_changes if fc.commit_id in [c.id for c in commits]))
    
    # Sprint completion (mock data)
    sprint_completion = 78
    
    # Open tasks (mock data)
    open_tasks = 12
    
    # Velocity score
    velocity_score = min(100, (total_commits_week * 2) + (active_contributors * 10))
    
    # Risk level
    risk_level = "low"
    if velocity_score < 50:
        risk_level = "high"
    elif velocity_score < 70:
        risk_level = "medium"
    
    # Code health score
    code_health_score = min(100, 92 - (len(commits) * 0.1))
    
    return {
        "total_commits_week": total_commits_week,
        "active_contributors": active_contributors,
        "files_changed": files_changed,
        "sprint_completion": sprint_completion,
        "open_tasks": open_tasks,
        "velocity_score": velocity_score,
        "risk_level": risk_level,
        "code_health_score": code_health_score
    }

def get_commit_analytics(commits: List[CommitLog], days: int, db: Session, repo_id: int) -> Dict[str, Any]:
    """Get commit analytics data"""
    
    # Daily commits
    daily_commits = {}
    for commit in commits:
        date = commit.commit_timestamp.date().isoformat()
        daily_commits[date] = daily_commits.get(date, 0) + 1
    
    # Weekly activity
    weekly_activity = {}
    for commit in commits:
        week = f"Week {((commit.commit_timestamp.day - 1) // 7) + 1}"
        if week not in weekly_activity:
            weekly_activity[week] = {"contributors": set(), "commits": 0}
        weekly_activity[week]["contributors"].add(commit.author_email)
        weekly_activity[week]["commits"] += 1
    
    weekly_activity_list = [
        {"week": week, "contributors": len(data["contributors"]), "commits": data["commits"]}
        for week, data in weekly_activity.items()
    ]
    
    # Module progress (mock data)
    module_progress = [
        {"module": "Frontend", "completion": 85},
        {"module": "Backend", "completion": 92},
        {"module": "Database", "completion": 78},
        {"module": "Integration", "completion": 71}
    ]
    
    # Commit heatmap (mock data)
    commit_heatmap = [
        {"day": "Mon", "hour": 9, "intensity": 3},
        {"day": "Mon", "hour": 14, "intensity": 5},
        {"day": "Tue", "hour": 10, "intensity": 2},
        {"day": "Tue", "hour": 16, "intensity": 4}
    ]
    
    # Sprint velocity (mock data)
    sprint_velocity = [
        {"sprint": "Sprint 1", "velocity": 45, "target": 50},
        {"sprint": "Sprint 2", "velocity": 67, "target": 60},
        {"sprint": "Sprint 3", "velocity": 89, "target": 80},
        {"sprint": "Sprint 4", "velocity": 127, "target": 100}
    ]
    
    return {
        "daily_commits": [{"date": date, "commits": count} for date, count in sorted(daily_commits.items())],
        "weekly_activity": weekly_activity_list,
        "module_progress": module_progress,
        "commit_heatmap": commit_heatmap,
        "sprint_velocity": sprint_velocity
    }

def get_codebase_structure(file_changes: List[FileChange]) -> Dict[str, Any]:
    """Get codebase structure visualization"""
    
    # Analyze file paths to determine structure
    frontend_files = []
    backend_files = []
    database_files = []
    
    for fc in file_changes[:20]:  # Limit to recent changes
        file_path = fc.file_path.lower()
        
        if 'src/' in file_path or 'components/' in file_path or 'pages/' in file_path:
            frontend_files.append({
                "name": file_path.split('/')[-1],
                "type": "file",
                "changed": True
            })
        elif 'app/' in file_path or 'routes/' in file_path or 'services/' in file_path:
            backend_files.append({
                "name": file_path.split('/')[-1],
                "type": "file",
                "changed": True
            })
        elif 'migration' in file_path or 'seed' in file_path:
            database_files.append({
                "name": file_path.split('/')[-1],
                "type": "file",
                "changed": True
            })
    
    return {
        "frontend": [
            {"name": "pages", "type": "folder", "changed": True},
            {"name": "components", "type": "folder", "changed": True},
            {"name": "hooks", "type": "folder", "changed": False},
            {"name": "utils", "type": "folder", "changed": False}
        ] + frontend_files,
        "backend": [
            {"name": "routes", "type": "folder", "changed": True},
            {"name": "services", "type": "folder", "changed": True},
            {"name": "models", "type": "folder", "changed": False}
        ] + backend_files,
        "database": [
            {"name": "migrations", "type": "folder", "changed": False},
            {"name": "seeds", "type": "folder", "changed": False}
        ] + database_files
    }

def get_architecture_diagrams() -> Dict[str, str]:
    """Get architecture diagrams using Mermaid syntax"""
    
    return {
        "system_architecture": "graph TD\n  A[React Frontend] --> B[FastAPI Backend]\n  B --> C[MySQL Database]\n  B --> D[GitHub Sync Engine]\n  B --> E[WebSocket Manager]",
        "dependency_map": "graph LR\n  components --> services\n  services --> models\n  models --> database\n  frontend --> backend",
        "api_flow": "graph TB\n  Client --> API\n  API --> Service\n  Service --> Database\n  Database --> Response",
        "user_role_flow": "graph TD\n  Developer --> FullAccess\n  ScrumMaster --> ReadOnly\n  ProductOwner --> Summary"
    }

def get_tech_stack() -> Dict[str, List[str]]:
    """Get technology stack information"""
    
    return {
        "frontend": ["React", "TypeScript", "Tailwind CSS", "Vite", "Recharts", "Monaco Editor"],
        "backend": ["FastAPI", "SQLAlchemy", "Pydantic", "JWT", "WebSockets"],
        "database": ["MySQL"],
        "other": ["GitHub Webhooks", "WebSockets", "JWT", "Mermaid.js", "Lucide Icons"]
    }

def get_recent_changed_files(file_changes: List[FileChange]) -> List[Dict[str, Any]]:
    """Get recent changed files"""
    
    return [
        {
            "filename": fc.file_path,
            "author": "Unknown",  # Would need to join with commits
            "timestamp": fc.commit_id,  # Would need to join with commits
            "type": fc.change_type,
            "size": fc.file_size or 0
        }
        for fc in file_changes[:20]
    ]

def get_ui_previews() -> List[Dict[str, Any]]:
    """Get UI previews (mock data)"""
    
    return [
        {
            "component": "Dashboard",
            "preview_url": "/api/previews/dashboard",
            "last_updated": datetime.utcnow().isoformat()
        },
        {
            "component": "Workspace",
            "preview_url": "/api/previews/workspace",
            "last_updated": datetime.utcnow().isoformat()
        }
    ]

def get_notifications(db: Session, repo_id: int) -> List[Dict[str, Any]]:
    """Get notifications"""
    
    # Get recent sync history for notifications
    sync_history = db.query(SyncHistory).filter(
        SyncHistory.repository_id == repo_id
    ).order_by(SyncHistory.started_at.desc()).limit(5).all()
    
    notifications = []
    
    for sync in sync_history:
        if sync.status == "success":
            notifications.append({
                "id": sync.id,
                "type": "push",
                "message": f"Sync completed: {sync.commits_processed} commits processed",
                "timestamp": sync.started_at.isoformat(),
                "read": False
            })
        elif sync.status == "failed":
            notifications.append({
                "id": sync.id,
                "type": "risk",
                "message": f"Sync failed: {sync.error_message or 'Unknown error'}",
                "timestamp": sync.started_at.isoformat(),
                "read": False
            })
    
    return notifications

def get_mock_workspace_data(project_id: int, user_role: str) -> Dict[str, Any]:
    """Get mock workspace data for demonstration"""
    
    return {
        "project": {
            "id": project_id,
            "name": "ScrumFlow Platform",
            "description": "Agile project management with GitHub integration"
        },
        "repository": {
            "name": "scrumflow-client-project",
            "owner": "joydeepchatterjee730",
            "branch": "main",
            "last_sync": datetime.utcnow().isoformat(),
            "default_branch": "main",
            "language": "TypeScript",
            "stars": 42,
            "forks": 8
        },
        "kpi_metrics": {
            "total_commits_week": 127,
            "active_contributors": 5,
            "files_changed": 34,
            "sprint_completion": 78,
            "open_tasks": 12,
            "velocity_score": 85,
            "risk_level": "low",
            "code_health_score": 92
        },
        "recent_commits": [
            {
                "id": 1,
                "commit_hash": "abc123",
                "author_name": "John Doe",
                "author_email": "john@example.com",
                "message": "Add premium dashboard components",
                "commit_timestamp": datetime.utcnow().isoformat(),
                "additions": 245,
                "deletions": 89,
                "changed_files": 12,
                "branch": "main"
            },
            {
                "id": 2,
                "commit_hash": "def456",
                "author_name": "Jane Smith",
                "author_email": "jane@example.com",
                "message": "Implement real-time WebSocket updates",
                "commit_timestamp": (datetime.utcnow() - timedelta(hours=1)).isoformat(),
                "additions": 156,
                "deletions": 34,
                "changed_files": 8,
                "branch": "main"
            }
        ],
        "commit_analytics": {
            "daily_commits": [
                {"date": "2024-04-12", "commits": 15},
                {"date": "2024-04-13", "commits": 23},
                {"date": "2024-04-14", "commits": 18},
                {"date": "2024-04-15", "commits": 31},
                {"date": "2024-04-16", "commits": 27},
                {"date": "2024-04-17", "commits": 19},
                {"date": "2024-04-18", "commits": 22}
            ],
            "weekly_activity": [
                {"week": "Week 1", "contributors": 3, "commits": 45},
                {"week": "Week 2", "contributors": 4, "commits": 67},
                {"week": "Week 3", "contributors": 5, "commits": 89},
                {"week": "Week 4", "contributors": 5, "commits": 127}
            ],
            "module_progress": [
                {"module": "Frontend", "completion": 85},
                {"module": "Backend", "completion": 92},
                {"module": "Database", "completion": 78},
                {"module": "Integration", "completion": 71}
            ],
            "commit_heatmap": [
                {"day": "Mon", "hour": 9, "intensity": 3},
                {"day": "Mon", "hour": 14, "intensity": 5},
                {"day": "Tue", "hour": 10, "intensity": 2},
                {"day": "Tue", "hour": 16, "intensity": 4}
            ],
            "sprint_velocity": [
                {"sprint": "Sprint 1", "velocity": 45, "target": 50},
                {"sprint": "Sprint 2", "velocity": 67, "target": 60},
                {"sprint": "Sprint 3", "velocity": 89, "target": 80},
                {"sprint": "Sprint 4", "velocity": 127, "target": 100}
            ]
        },
        "codebase_structure": {
            "frontend": [
                {"name": "pages", "type": "folder", "changed": True},
                {"name": "components", "type": "folder", "changed": True},
                {"name": "hooks", "type": "folder", "changed": False},
                {"name": "utils", "type": "folder", "changed": False}
            ],
            "backend": [
                {"name": "routes", "type": "folder", "changed": True},
                {"name": "services", "type": "folder", "changed": True},
                {"name": "models", "type": "folder", "changed": False}
            ],
            "database": [
                {"name": "migrations", "type": "folder", "changed": False},
                {"name": "seeds", "type": "folder", "changed": False}
            ]
        },
        "architecture_diagrams": {
            "system_architecture": "graph TD\n  A[React Frontend] --> B[FastAPI Backend]\n  B --> C[MySQL Database]\n  B --> D[GitHub Sync Engine]",
            "dependency_map": "graph LR\n  components --> services\n  services --> models\n  models --> database",
            "api_flow": "graph TB\n  Client --> API\n  API --> Service\n  Service --> Database",
            "user_role_flow": "graph TD\n  Developer --> FullAccess\n  ScrumMaster --> ReadOnly\n  ProductOwner --> Summary"
        },
        "tech_stack": {
            "frontend": ["React", "TypeScript", "Tailwind CSS", "Vite"],
            "backend": ["FastAPI", "SQLAlchemy", "Pydantic"],
            "database": ["MySQL"],
            "other": ["GitHub Webhooks", "WebSockets", "JWT"]
        },
        "changed_files": [
            {
                "filename": "src/pages/Workspace.tsx",
                "author": "John Doe",
                "timestamp": datetime.utcnow().isoformat(),
                "type": "modified",
                "size": 2456
            },
            {
                "filename": "src/components/Dashboard.tsx",
                "author": "Jane Smith",
                "timestamp": (datetime.utcnow() - timedelta(hours=1)).isoformat(),
                "type": "added",
                "size": 1234
            }
        ],
        "ui_previews": [
            {
                "component": "Dashboard",
                "preview_url": "/api/previews/dashboard",
                "last_updated": datetime.utcnow().isoformat()
            }
        ],
        "notifications": [
            {
                "id": 1,
                "type": "push",
                "message": "New push detected in main branch",
                "timestamp": datetime.utcnow().isoformat(),
                "read": False
            },
            {
                "id": 2,
                "type": "contributor",
                "message": "New contributor joined the project",
                "timestamp": (datetime.utcnow() - timedelta(hours=2)).isoformat(),
                "read": False
            }
        ],
        "user_role": user_role
    }

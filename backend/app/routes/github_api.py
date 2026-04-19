"""
GitHub API Routes - Webhook endpoints and analytics dashboard
"""
from fastapi import APIRouter, Depends, HTTPException, Request, BackgroundTasks, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from typing import Dict, Any, List, Optional
import json
from datetime import datetime, timedelta

from app.database import get_db
from app.models import User, Project
from app.models_github import GitHubRepository, CommitLog, FileChange, SyncHistory
from app.routes.auth import get_current_user, get_current_user_optional
from app.config_github import is_github_configured, get_github_repo_full_name, get_github_web_url, github_settings
from app.services.github_integration import github_integration
from app.websockets import manager

router = APIRouter()

@router.post("/webhook")
async def github_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """GitHub webhook endpoint for real-time event processing"""
    # Get signature
    signature = request.headers.get("X-Hub-Signature-256", "")
    
    # Get event type
    event_type = request.headers.get("X-GitHub-Event", "")
    
    # Read payload
    body = await request.body()
    
    try:
        payload = json.loads(body)
        
        # Verify signature
        if not github_integration.verify_webhook_signature(body, signature):
            raise HTTPException(status_code=401, detail="Invalid webhook signature")
        
        # Process webhook event in background
        background_tasks.add_task(
            process_github_webhook,
            event_type,
            payload,
            db
        )
        
        return {"status": "received", "event": event_type}
        
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON payload")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Webhook processing error: {str(e)}")

async def process_github_webhook(event_type: str, payload: dict, db: Session):
    """Process GitHub webhook events"""
    try:
        result = github_integration.process_webhook_event(event_type, payload, db)
        
        if result.get("success"):
            # Broadcast to WebSocket
            await manager.broadcast_to_project(
                "github-webhook",  # You might want to map this to actual project ID
                {
                    "type": "github_webhook",
                    "event": event_type,
                    "data": result,
                    "timestamp": datetime.utcnow().isoformat()
                }
            )
        
    except Exception as e:
        print(f"Error processing webhook: {str(e)}")

@router.get("/status")
async def get_github_status():
    """Get GitHub integration status and configuration"""
    if not is_github_configured():
        return {
            "configured": False,
            "connection": {"success": False, "configured": False},
            "webhook_url": github_integration.github_webhook_url,
        }
    try:
        connection_test = github_integration.test_connection()
        rate_limit = github_integration.get_rate_limit()
        repo_info = github_integration.get_repository_info()

        return {
            "configured": True,
            "connection": connection_test,
            "rate_limit": rate_limit,
            "repository": repo_info,
            "webhook_url": github_integration.github_webhook_url,
        }

    except Exception as e:
        return {
            "configured": False,
            "error": str(e),
        }


def _aggregate_file_changes(commits: List[Dict[str, Any]], top: int = 40) -> List[Dict[str, Any]]:
    by_path: Dict[str, Dict[str, Any]] = {}
    for c in commits:
        for f in c.get("files") or []:
            path = f.get("filename") or ""
            if not path:
                continue
            if path not in by_path:
                by_path[path] = {
                    "path": path,
                    "additions": 0,
                    "deletions": 0,
                    "commits_touched": 0,
                    "last_status": f.get("status"),
                }
            by_path[path]["additions"] += int(f.get("additions") or 0)
            by_path[path]["deletions"] += int(f.get("deletions") or 0)
            by_path[path]["commits_touched"] += 1
            by_path[path]["last_status"] = f.get("status")
    ranked = sorted(
        by_path.values(),
        key=lambda x: x["additions"] + x["deletions"],
        reverse=True,
    )
    return ranked[:top]


def _activity_timeline(commits: List[Dict[str, Any]], prs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []
    for c in commits:
        auth = c.get("author") or {}
        items.append(
            {
                "kind": "commit",
                "id": c.get("sha"),
                "title": (c.get("message") or "").split("\n")[0][:200],
                "author": auth.get("name") or auth.get("email") or "unknown",
                "timestamp": c.get("date"),
                "branch": None,
            }
        )
    for pr in prs:
        items.append(
            {
                "kind": "pull_request",
                "id": str(pr.get("number")),
                "title": pr.get("title"),
                "author": pr.get("user") or "",
                "timestamp": pr.get("updated_at"),
                "branch": pr.get("head"),
            }
        )
    items.sort(key=lambda x: (x.get("timestamp") or ""), reverse=True)
    return items[:80]


def _mock_live_pack() -> Dict[str, Any]:
    now = datetime.utcnow()
    return {
        "source": "mock",
        "generated_at": now.isoformat() + "Z",
        "webhook_url": None,
        "connection": {"success": False, "configured": False, "message": "Demo data — set GITHUB_* in backend/.env"},
        "repository": {
            "full_name": "demo-org/scrumflow-demo",
            "name": "scrumflow-demo",
            "default_branch": "main",
            "description": "Mock repository for UI preview",
        },
        "branches": [
            {"name": "main", "default": True, "protected": False},
            {"name": "feature/auth", "default": False, "protected": False},
        ],
        "commits": [
            {
                "sha": "a1b2c3d",
                "message": "chore: sync workspace metrics\n",
                "author": {"name": "Alex Dev", "email": "alex@example.com", "date": now.isoformat() + "Z"},
                "stats": {"additions": 12, "deletions": 3, "total": 15},
                "files": [
                    {"filename": "src/lib/api.ts", "status": "modified", "additions": 8, "deletions": 2},
                ],
                "url": "https://github.com/demo-org/scrumflow-demo/commit/a1b2c3d",
                "date": now.isoformat() + "Z",
            }
        ],
        "pull_requests": [
            {
                "number": 42,
                "title": "Add GitHub live sync panel",
                "state": "open",
                "user": "jane",
                "html_url": "https://github.com/demo-org/scrumflow-demo/pull/42",
                "head": "feature/sync",
                "base": "main",
                "updated_at": now.isoformat() + "Z",
            }
        ],
        "contributors": [
            {"login": "alex", "contributions": 120, "avatar_url": "", "html_url": "https://github.com/alex"},
        ],
        "file_changes_summary": [
            {"path": "src/lib/api.ts", "additions": 8, "deletions": 2, "commits_touched": 1, "last_status": "modified"}
        ],
        "activity_timeline": _activity_timeline(
            [
                {
                    "sha": "a1b2c3d",
                    "message": "chore: sync workspace metrics",
                    "author": {"name": "Alex Dev", "email": "a@e.com", "date": now.isoformat() + "Z"},
                    "date": now.isoformat() + "Z",
                }
            ],
            [
                {
                    "number": 42,
                    "title": "Add GitHub live sync panel",
                    "user": "jane",
                    "updated_at": now.isoformat() + "Z",
                    "head": "feature/sync",
                }
            ],
        ),
        "last_sync_at": None,
    }


def _accessible_project(db: Session, user: User, project_id: Optional[int]) -> Optional[Project]:
    q = db.query(Project).filter(
        or_(Project.created_by == user.id, Project.members.any(User.id == user.id))
    )
    if project_id is not None:
        return q.filter(Project.id == project_id).first()
    return q.first()


@router.get("/live-pack")
async def get_live_pack(
    branch: Optional[str] = Query(None),
    limit: int = Query(default=25, ge=1, le=100),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    """
    Unified payload for repository monitor: commits, branches, PRs, contributors, file rollup, webhook URL.
    Uses source=github when GITHUB_* is set (requires auth); otherwise returns source=mock without auth.
    """
    if not is_github_configured():
        return _mock_live_pack()

    if current_user is None:
        raise HTTPException(status_code=401, detail="Authentication required when GitHub is configured")

    try:
        connection = github_integration.test_connection()
        repo_info = github_integration.get_repository_info()
        branches = github_integration.get_branches()
        commits_raw = github_integration.get_commits(branch=branch, limit=min(limit, 50))
        commits: List[Dict[str, Any]] = []
        for i, c in enumerate(commits_raw):
            if i < 10:
                detail = github_integration.get_commit_detail(c.get("sha") or "")
                commits.append(detail if detail else c)
            else:
                commits.append(c)
        prs = github_integration.get_pull_requests(state="open", limit=20)
        contributors = github_integration.get_contributors(limit=30)

        last_sync_at = None
        gr = (
            db.query(GitHubRepository)
            .filter(GitHubRepository.repository_name == (repo_info.get("full_name") or get_github_repo_full_name()))
            .order_by(GitHubRepository.last_sync.desc().nulls_last())
            .first()
        )
        if gr and gr.last_sync:
            last_sync_at = gr.last_sync.isoformat()

        return {
            "source": "github",
            "generated_at": datetime.utcnow().isoformat() + "Z",
            "webhook_url": github_integration.github_webhook_url,
            "connection": connection,
            "repository": repo_info,
            "branches": branches,
            "commits": commits,
            "pull_requests": prs,
            "contributors": contributors,
            "file_changes_summary": _aggregate_file_changes(commits),
            "activity_timeline": _activity_timeline(commits, prs),
            "last_sync_at": last_sync_at,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"live-pack failed: {str(e)}")


@router.post("/sync-now")
async def sync_now(
    project_id: Optional[int] = Query(None),
    branch: Optional[str] = Query(None),
    limit: int = Query(default=30, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Pull recent commits from GitHub into CommitLog / FileChange for an accessible project."""
    if not is_github_configured():
        return {
            "source": "mock",
            "synced": False,
            "message": "GitHub not configured",
        }

    project = _accessible_project(db, current_user, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="No accessible project (pass project_id)")

    try:
        repo_info = github_integration.get_repository_info()
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))

    full_name = repo_info.get("full_name") or get_github_repo_full_name()
    default_br = repo_info.get("default_branch") or github_integration.get_default_branch()
    sync_branch = branch or default_br

    gr = db.query(GitHubRepository).filter(GitHubRepository.project_id == project.id).first()
    if not gr:
        gr = GitHubRepository(
            project_id=project.id,
            repository_url=get_github_web_url(),
            repository_name=full_name,
            owner=repo_info.get("owner", {}).get("login") or github_settings.owner,
            branch=sync_branch,
            access_token=(github_settings.token or "")[:500] if github_settings.token else None,
            webhook_secret=github_settings.webhook_secret,
            is_active=True,
        )
        db.add(gr)
        db.commit()
        db.refresh(gr)
    elif gr.repository_name != full_name or gr.branch != sync_branch:
        gr.repository_name = full_name
        gr.repository_url = get_github_web_url()
        gr.branch = sync_branch
        gr.owner = repo_info.get("owner", {}).get("login") or gr.owner
        db.commit()

    sync_hist = SyncHistory(
        repository_id=gr.id,
        sync_type="manual",
        status="processing",
        started_at=datetime.utcnow(),
    )
    db.add(sync_hist)
    db.commit()
    db.refresh(sync_hist)

    commits_processed = 0
    files_processed = 0
    try:
        listed = github_integration.get_commits(branch=sync_branch, limit=limit)
        for c in listed:
            sha = c.get("sha")
            if not sha:
                continue
            exists = (
                db.query(CommitLog)
                .filter(CommitLog.repository_id == gr.id, CommitLog.commit_hash == sha)
                .first()
            )
            if exists:
                continue

            detail = github_integration.get_commit_detail(sha) or c
            auth = detail.get("author") or {}
            raw_date = auth.get("date") or detail.get("date")
            if raw_date:
                try:
                    commit_ts = datetime.fromisoformat(raw_date.replace("Z", "+00:00"))
                except ValueError:
                    commit_ts = datetime.utcnow()
            else:
                commit_ts = datetime.utcnow()

            stats = detail.get("stats") or {}
            files = detail.get("files") or []
            msg = (detail.get("message") or "").strip() or "(no message)"

            commit_row = CommitLog(
                repository_id=gr.id,
                commit_hash=sha,
                author_name=auth.get("name") or "unknown",
                author_email=auth.get("email") or "unknown@users.noreply.github.com",
                message=msg[:10000],
                commit_timestamp=commit_ts,
                additions=int(stats.get("additions") or 0),
                deletions=int(stats.get("deletions") or 0),
                changed_files=len(files),
                branch=sync_branch,
            )
            db.add(commit_row)
            db.commit()
            db.refresh(commit_row)

            for f in files:
                fp = f.get("filename") or ""
                if not fp:
                    continue
                db.add(
                    FileChange(
                        repository_id=gr.id,
                        commit_id=commit_row.id,
                        file_path=fp[:1000],
                        file_name=fp.split("/")[-1][:255],
                        change_type=(f.get("status") or "modified")[:20],
                        additions=int(f.get("additions") or 0),
                        deletions=int(f.get("deletions") or 0),
                    )
                )
                files_processed += 1
            commits_processed += 1

        gr.last_sync = datetime.utcnow()
        sync_hist.status = "success"
        sync_hist.commits_processed = commits_processed
        sync_hist.files_processed = files_processed
        sync_hist.completed_at = datetime.utcnow()
        db.commit()

        return {
            "source": "github",
            "synced": True,
            "repository": full_name,
            "branch": sync_branch,
            "commits_processed": commits_processed,
            "files_processed": files_processed,
            "sync_history_id": sync_hist.id,
        }
    except Exception as e:
        sync_hist.status = "failed"
        sync_hist.error_message = str(e)
        sync_hist.completed_at = datetime.utcnow()
        db.commit()
        raise HTTPException(status_code=500, detail=f"sync failed: {str(e)}")

@router.get("/analytics")
async def get_commit_analytics(
    days: int = Query(default=30, ge=1, le=365),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get comprehensive commit analytics"""
    try:
        analytics = github_integration.get_commit_analytics(days=days)
        
        # Get additional database statistics
        total_commits_db = db.query(CommitLog).count()
        total_file_changes = db.query(FileChange).count()
        unique_authors_db = db.query(CommitLog.author_email).distinct().count()
        
        return {
            "analytics": analytics,
            "database_stats": {
                "total_commits": total_commits_db,
                "total_file_changes": total_file_changes,
                "unique_authors": unique_authors_db
            },
            "generated_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get analytics: {str(e)}")

@router.get("/commits")
async def get_commits(
    since: Optional[str] = Query(None),
    until: Optional[str] = Query(None),
    branch: Optional[str] = Query(None),
    limit: int = Query(default=50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get commits with filtering options"""
    try:
        # Parse date parameters
        since_date = None
        until_date = None
        
        if since:
            since_date = datetime.fromisoformat(since.replace('Z', '+00:00'))
        if until:
            until_date = datetime.fromisoformat(until.replace('Z', '+00:00'))
        
        commits = github_integration.get_commits(
            since=since_date,
            until=until_date,
            branch=branch,
            limit=limit
        )
        
        return {
            "commits": commits,
            "filters": {
                "since": since,
                "until": until,
                "branch": branch,
                "limit": limit
            },
            "total": len(commits)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get commits: {str(e)}")

@router.get("/branches")
async def get_branches(current_user: User = Depends(get_current_user)):
    """Get all branches in the repository"""
    try:
        branches = github_integration.get_branches()
        return {"branches": branches}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get branches: {str(e)}")

@router.get("/dashboard")
async def get_dashboard_data(
    days: int = Query(default=30, ge=1, le=365),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get comprehensive dashboard data"""
    try:
        # Get repository info
        repo_info = github_integration.get_repository_info()
        
        # Get analytics
        analytics = github_integration.get_commit_analytics(days=days)
        
        # Get recent commits from database
        recent_commits = db.query(CommitLog).order_by(
            CommitLog.commit_timestamp.desc()
        ).limit(20).all()
        
        # Get recent file changes
        recent_changes = db.query(FileChange).order_by(
            FileChange.id.desc()
        ).limit(50).all()
        
        # Get branches
        branches = github_integration.get_branches()
        
        # Get sync history
        recent_syncs = db.query(SyncHistory).order_by(
            SyncHistory.started_at.desc()
        ).limit(10).all()
        
        return {
            "repository": repo_info,
            "analytics": analytics,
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
                for commit in recent_commits
            ],
            "recent_changes": [
                {
                    "id": change.id,
                    "file_path": change.file_path,
                    "file_name": change.file_name,
                    "change_type": change.change_type,
                    "additions": change.additions,
                    "deletions": change.deletions,
                    "file_size": change.file_size
                }
                for change in recent_changes
            ],
            "branches": branches,
            "sync_history": [
                {
                    "id": sync.id,
                    "sync_type": sync.sync_type,
                    "status": sync.status,
                    "commits_processed": sync.commits_processed,
                    "files_processed": sync.files_processed,
                    "error_message": sync.error_message,
                    "started_at": sync.started_at.isoformat(),
                    "completed_at": sync.completed_at.isoformat() if sync.completed_at else None
                }
                for sync in recent_syncs
            ],
            "generated_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get dashboard data: {str(e)}")

# Webhook Management
@router.post("/webhooks")
async def create_webhook(
    webhook_url: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    """Create a new webhook"""
    try:
        if current_user.role not in ["admin", "scrum_master"]:
            raise HTTPException(status_code=403, detail="Not authorized to create webhooks")
        
        result = github_integration.create_webhook(webhook_url)
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create webhook: {str(e)}")

@router.get("/webhooks")
async def list_webhooks(current_user: User = Depends(get_current_user)):
    """List all webhooks"""
    try:
        if current_user.role not in ["admin", "scrum_master"]:
            raise HTTPException(status_code=403, detail="Not authorized to view webhooks")
        
        webhooks = github_integration.list_webhooks()
        return {"webhooks": webhooks}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list webhooks: {str(e)}")

@router.delete("/webhooks/{webhook_id}")
async def delete_webhook(
    webhook_id: int,
    current_user: User = Depends(get_current_user)
):
    """Delete a webhook"""
    try:
        if current_user.role not in ["admin", "scrum_master"]:
            raise HTTPException(status_code=403, detail="Not authorized to delete webhooks")
        
        result = github_integration.delete_webhook(webhook_id)
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete webhook: {str(e)}")

# Statistics and Reports
@router.get("/stats/summary")
async def get_stats_summary(
    days: int = Query(default=30, ge=1, le=365),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get summary statistics"""
    try:
        # Get date range
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)
        
        # Database queries
        total_commits = db.query(CommitLog).filter(
            CommitLog.commit_timestamp >= start_date
        ).count()
        
        unique_authors = db.query(CommitLog.author_email).filter(
            CommitLog.commit_timestamp >= start_date
        ).distinct().count()
        
        total_additions = db.query(func.sum(CommitLog.additions)).filter(
            CommitLog.commit_timestamp >= start_date
        ).scalar() or 0
        
        total_deletions = db.query(func.sum(CommitLog.deletions)).filter(
            CommitLog.commit_timestamp >= start_date
        ).scalar() or 0
        
        total_file_changes = db.query(FileChange).filter(
            FileChange.commit_id.in_(
                db.query(CommitLog.id).filter(
                    CommitLog.commit_timestamp >= start_date
                )
            )
        ).count()
        
        # Top contributors
        top_contributors = db.query(
            CommitLog.author_email,
            func.count(CommitLog.id).label('commits')
        ).filter(
            CommitLog.commit_timestamp >= start_date
        ).group_by(CommitLog.author_email).order_by(
            func.desc('commits')
        ).limit(5).all()
        
        # File change types
        file_change_types = db.query(
            FileChange.change_type,
            func.count(FileChange.id).label('count')
        ).filter(
            FileChange.commit_id.in_(
                db.query(CommitLog.id).filter(
                    CommitLog.commit_timestamp >= start_date
                )
            )
        ).group_by(FileChange.change_type).all()
        
        return {
            "period": {
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat(),
                "days": days
            },
            "summary": {
                "total_commits": total_commits,
                "unique_authors": unique_authors,
                "total_additions": total_additions,
                "total_deletions": total_deletions,
                "net_changes": total_additions - total_deletions,
                "total_file_changes": total_file_changes
            },
            "top_contributors": [
                {"email": author, "commits": commits}
                for author, commits in top_contributors
            ],
            "file_change_types": [
                {"type": change_type, "count": count}
                for change_type, count in file_change_types
            ],
            "generated_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get stats summary: {str(e)}")

@router.get("/stats/daily")
async def get_daily_stats(
    days: int = Query(default=30, ge=1, le=365),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get daily statistics"""
    try:
        # Get date range
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)
        
        # Daily commit counts
        daily_commits = db.query(
            func.date(CommitLog.commit_timestamp).label('date'),
            func.count(CommitLog.id).label('commits'),
            func.sum(CommitLog.additions).label('additions'),
            func.sum(CommitLog.deletions).label('deletions')
        ).filter(
            CommitLog.commit_timestamp >= start_date
        ).group_by(
            func.date(CommitLog.commit_timestamp)
        ).order_by('date').all()
        
        return {
            "period": {
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat(),
                "days": days
            },
            "daily_stats": [
                {
                    "date": date.isoformat(),
                    "commits": commits,
                    "additions": additions or 0,
                    "deletions": deletions or 0,
                    "net_changes": (additions or 0) - (deletions or 0)
                }
                for date, commits, additions, deletions in daily_commits
            ],
            "generated_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get daily stats: {str(e)}")

@router.get("/stats/authors")
async def get_author_stats(
    days: int = Query(default=30, ge=1, le=365),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get author-specific statistics"""
    try:
        # Get date range
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)
        
        # Author statistics
        author_stats = db.query(
            CommitLog.author_email,
            CommitLog.author_name,
            func.count(CommitLog.id).label('commits'),
            func.sum(CommitLog.additions).label('additions'),
            func.sum(CommitLog.deletions).label('deletions'),
            func.min(CommitLog.commit_timestamp).label('first_commit'),
            func.max(CommitLog.commit_timestamp).label('last_commit')
        ).filter(
            CommitLog.commit_timestamp >= start_date
        ).group_by(
            CommitLog.author_email,
            CommitLog.author_name
        ).order_by(
            func.desc('commits')
        ).all()
        
        return {
            "period": {
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat(),
                "days": days
            },
            "authors": [
                {
                    "email": email,
                    "name": name,
                    "commits": commits,
                    "additions": additions or 0,
                    "deletions": deletions or 0,
                    "net_changes": (additions or 0) - (deletions or 0),
                    "first_commit": first_commit.isoformat() if first_commit else None,
                    "last_commit": last_commit.isoformat() if last_commit else None
                }
                for email, name, commits, additions, deletions, first_commit, last_commit in author_stats
            ],
            "generated_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get author stats: {str(e)}")

"""
GitHub Sync Service - Handles webhook events and repository synchronization
"""
import requests
import json
import hmac
import hashlib
from typing import Dict, List, Optional, Any
from sqlalchemy.orm import Session
from datetime import datetime
from app.models_github import GitHubRepository, CommitLog, FileChange, SyncHistory
from app.database import get_db

class GitHubSyncService:
    """Service for GitHub repository synchronization and webhook handling"""
    
    def __init__(self, access_token: Optional[str] = None):
        self.access_token = access_token
        self.base_url = "https://api.github.com"
        self.headers = {
            "Accept": "application/vnd.github.v3+json",
            "User-Agent": "ScrumFlow-GitHub-Sync"
        }
        if access_token:
            self.headers["Authorization"] = f"token {access_token}"
    
    def parse_repository_url(self, repo_url: str) -> Dict[str, str]:
        """Parse GitHub repository URL to extract owner and repo name"""
        import re
        
        patterns = [
            r'github\.com/([^/]+)/([^/]+?)(?:\.git)?$',  # https://github.com/owner/repo
            r'github\.com/([^/]+)/([^/]+)/*',          # https://github.com/owner/repo/
        ]
        
        for pattern in patterns:
            match = re.search(pattern, repo_url)
            if match:
                return {
                    "owner": match.group(1),
                    "repo": match.group(2).replace('.git', ''),
                    "api_url": f"https://api.github.com/repos/{match.group(1)}/{match.group(2).replace('.git', '')}"
                }
        
        raise ValueError("Invalid GitHub repository URL")
    
    def verify_webhook_signature(self, payload: bytes, signature: str, secret: str) -> bool:
        """Verify GitHub webhook signature"""
        if not secret:
            return False
        
        expected_signature = hmac.new(
            secret.encode('utf-8'),
            payload,
            hashlib.sha256
        ).hexdigest()
        
        return hmac.compare_digest(f"sha256={expected_signature}", signature)
    
    def get_repository_info(self, owner: str, repo: str) -> Dict[str, Any]:
        """Get repository information from GitHub API"""
        try:
            response = requests.get(
                f"{self.base_url}/repos/{owner}/{repo}",
                headers=self.headers
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                raise Exception(f"GitHub API Error: {response.status_code}")
                
        except Exception as e:
            raise Exception(f"Failed to fetch repository info: {str(e)}")
    
    def get_commit_details(self, owner: str, repo: str, commit_hash: str) -> Dict[str, Any]:
        """Get detailed commit information"""
        try:
            response = requests.get(
                f"{self.base_url}/repos/{owner}/{repo}/commits/{commit_hash}",
                headers=self.headers
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                raise Exception(f"GitHub API Error: {response.status_code}")
                
        except Exception as e:
            raise Exception(f"Failed to fetch commit details: {str(e)}")
    
    def process_push_event(self, payload: Dict, db: Session) -> Dict[str, Any]:
        """Process GitHub push webhook event"""
        try:
            # Extract repository info
            repo_data = payload.get("repository", {})
            repo_full_name = repo_data.get("full_name", "")
            owner = repo_data.get("owner", {}).get("login", "")
            repo_name = repo_data.get("name", "")
            
            # Find connected repository
            repository = db.query(GitHubRepository).filter(
                GitHubRepository.repository_name == repo_full_name,
                GitHubRepository.is_active == True
            ).first()
            
            if not repository:
                return {"success": False, "error": "Repository not connected"}
            
            # Create sync history record
            sync_history = SyncHistory(
                repository_id=repository.id,
                sync_type="webhook",
                status="processing",
                started_at=datetime.utcnow()
            )
            db.add(sync_history)
            db.commit()
            db.refresh(sync_history)
            
            # Process commits
            commits_data = payload.get("commits", [])
            commits_processed = 0
            files_processed = 0
            
            for commit_data in commits_data:
                # Create commit log
                commit = CommitLog(
                    repository_id=repository.id,
                    commit_hash=commit_data.get("id", ""),
                    author_name=commit_data.get("author", {}).get("name", ""),
                    author_email=commit_data.get("author", {}).get("email", ""),
                    message=commit_data.get("message", ""),
                    commit_timestamp=datetime.fromisoformat(
                        commit_data.get("timestamp", "").replace("Z", "+00:00")
                    ),
                    additions=len(commit_data.get("added", [])),
                    deletions=len(commit_data.get("removed", [])),
                    changed_files=len(commit_data.get("modified", [])) + len(commit_data.get("added", [])) + len(commit_data.get("removed", [])),
                    branch=payload.get("ref", "").replace("refs/heads/", "")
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
                        repository_id=repository.id,
                        commit_id=commit.id,
                        file_path=file_path,
                        file_name=file_path.split("/")[-1],
                        change_type="added"
                    )
                    db.add(file_change)
                    files_processed += 1
                
                for file_path in modified_files:
                    file_change = FileChange(
                        repository_id=repository.id,
                        commit_id=commit.id,
                        file_path=file_path,
                        file_name=file_path.split("/")[-1],
                        change_type="modified"
                    )
                    db.add(file_change)
                    files_processed += 1
                
                for file_path in removed_files:
                    file_change = FileChange(
                        repository_id=repository.id,
                        commit_id=commit.id,
                        file_path=file_path,
                        file_name=file_path.split("/")[-1],
                        change_type="deleted"
                    )
                    db.add(file_change)
                    files_processed += 1
                
                commits_processed += 1
            
            # Update repository last sync
            repository.last_sync = datetime.utcnow()
            
            # Update sync history
            sync_history.status = "success"
            sync_history.commits_processed = commits_processed
            sync_history.files_processed = files_processed
            sync_history.completed_at = datetime.utcnow()
            
            db.commit()
            
            return {
                "success": True,
                "commits_processed": commits_processed,
                "files_processed": files_processed,
                "sync_history_id": sync_history.id
            }
            
        except Exception as e:
            # Update sync history with error
            if 'sync_history' in locals():
                sync_history.status = "failed"
                sync_history.error_message = str(e)
                sync_history.completed_at = datetime.utcnow()
                db.commit()
            
            return {"success": False, "error": str(e)}
    
    def get_recent_commits(self, repository_id: int, db: Session, limit: int = 50) -> List[Dict]:
        """Get recent commits for a repository"""
        commits = db.query(CommitLog).filter(
            CommitLog.repository_id == repository_id
        ).order_by(CommitLog.commit_timestamp.desc()).limit(limit).all()
        
        return [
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
            for commit in commits
        ]
    
    def get_recent_file_changes(self, repository_id: int, db: Session, limit: int = 100) -> List[Dict]:
        """Get recent file changes for a repository"""
        changes = db.query(FileChange).filter(
            FileChange.repository_id == repository_id
        ).order_by(FileChange.id.desc()).limit(limit).all()
        
        return [
            {
                "id": change.id,
                "file_path": change.file_path,
                "file_name": change.file_name,
                "change_type": change.change_type,
                "additions": change.additions,
                "deletions": change.deletions,
                "file_size": change.file_size
            }
            for change in changes
        ]
    
    def get_commit_frequency_data(self, repository_id: int, db: Session) -> List[Dict]:
        """Get commit frequency data for the last 30 days"""
        from sqlalchemy import func, extract
        
        # Get commit counts by day for the last 30 days
        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        
        results = db.query(
            func.date(CommitLog.commit_timestamp).label('date'),
            func.count(CommitLog.id).label('count')
        ).filter(
            CommitLog.repository_id == repository_id,
            CommitLog.commit_timestamp >= thirty_days_ago
        ).group_by(
            func.date(CommitLog.commit_timestamp)
        ).order_by('date').all()
        
        return [
            {
                "date": result.date.strftime('%Y-%m-%d'),
                "commits": result.count
            }
            for result in results
        ]
    
    def get_latest_contributor(self, repository_id: int, db: Session) -> Optional[Dict]:
        """Get the latest contributor to the repository"""
        latest_commit = db.query(CommitLog).filter(
            CommitLog.repository_id == repository_id
        ).order_by(CommitLog.commit_timestamp.desc()).first()
        
        if latest_commit:
            return {
                "name": latest_commit.author_name,
                "email": latest_commit.author_email,
                "latest_commit": latest_commit.message,
                "timestamp": latest_commit.commit_timestamp.isoformat()
            }
        
        return None
    
    def get_repository_stats(self, repository_id: int, db: Session) -> Dict[str, Any]:
        """Get repository statistics"""
        # Total commits
        total_commits = db.query(CommitLog).filter(
            CommitLog.repository_id == repository_id
        ).count()
        
        # Total contributors
        total_contributors = db.query(CommitLog.author_email).filter(
            CommitLog.repository_id == repository_id
        ).distinct().count()
        
        # Total file changes
        total_file_changes = db.query(FileChange).filter(
            FileChange.repository_id == repository_id
        ).count()
        
        # Last sync
        repository = db.query(GitHubRepository).filter(
            GitHubRepository.id == repository_id
        ).first()
        
        return {
            "total_commits": total_commits,
            "total_contributors": total_contributors,
            "total_file_changes": total_file_changes,
            "last_sync": repository.last_sync.isoformat() if repository.last_sync else None,
            "branch": repository.branch if repository else None
        }
    
    def create_webhook(self, owner: str, repo: str, webhook_url: str, secret: str) -> Dict[str, Any]:
        """Create webhook for repository"""
        payload = {
            "name": "web",
            "active": True,
            "events": ["push", "pull_request", "issues"],
            "config": {
                "url": webhook_url,
                "content_type": "json",
                "secret": secret,
                "insecure_ssl": False
            }
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/repos/{owner}/{repo}/hooks",
                headers=self.headers,
                json=payload
            )
            
            if response.status_code == 201:
                return {"success": True, "webhook": response.json()}
            else:
                return {"success": False, "error": response.text}
                
        except Exception as e:
            return {"success": False, "error": str(e)}

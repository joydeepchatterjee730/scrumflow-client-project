"""
GitHub Integration Service — env-based credentials; safe when not configured.
"""
import requests
import hmac
import hashlib
from typing import Dict, List, Optional, Any
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from app.config_github import github_settings, get_github_repo_full_name, get_github_api_url, is_github_configured
from app.models_github import GitHubRepository, CommitLog, FileChange, SyncHistory


class GitHubIntegrationService:
    """GitHub REST API + webhook helpers. Uses `_ok` when GITHUB_* env is missing."""

    def __init__(self):
        self._ok = is_github_configured()
        if not self._ok:
            self.token = None
            self.owner = None
            self.repo = None
            self.base_url = github_settings.api_base
            self.web_url = github_settings.web_base
            self.headers = {}
            return

        self.token = github_settings.token
        self.owner = github_settings.owner
        self.repo = github_settings.repo
        self.base_url = github_settings.api_base
        self.web_url = github_settings.web_base
        self.headers = {
            "Authorization": f"token {self.token}",
            "Accept": "application/vnd.github.v3+json",
            "User-Agent": "ScrumFlow-GitHub-Integration",
        }

    @property
    def github_webhook_url(self) -> Optional[str]:
        return github_settings.webhook_url

    def test_connection(self) -> Dict[str, Any]:
        if not self._ok:
            return {
                "success": False,
                "configured": False,
                "message": "Set GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO in backend/.env",
            }
        try:
            response = requests.get(f"{self.base_url}/user", headers=self.headers, timeout=20)
            if response.status_code == 200:
                user_data = response.json()
                return {
                    "success": True,
                    "configured": True,
                    "user": {
                        "login": user_data.get("login"),
                        "name": user_data.get("name"),
                        "email": user_data.get("email"),
                        "avatar_url": user_data.get("avatar_url"),
                    },
                    "rate_limit": self.get_rate_limit(),
                }
            return {
                "success": False,
                "error": f"GitHub API Error: {response.status_code}",
                "message": response.text[:500],
            }
        except Exception as e:
            return {"success": False, "error": "Connection failed", "message": str(e)}

    def get_rate_limit(self) -> Dict[str, Any]:
        if not self._ok:
            return {"error": "GitHub not configured"}
        try:
            response = requests.get(f"{self.base_url}/rate_limit", headers=self.headers, timeout=15)
            if response.status_code == 200:
                data = response.json()
                return {
                    "limit": data["resources"]["core"]["limit"],
                    "remaining": data["resources"]["core"]["remaining"],
                    "reset": data["resources"]["core"]["reset"],
                    "used": data["resources"]["core"]["limit"] - data["resources"]["core"]["remaining"],
                }
            return {"error": "Failed to get rate limit"}
        except Exception:
            return {"error": "Failed to get rate limit"}

    def get_repository_info(self) -> Dict[str, Any]:
        if not self._ok:
            return {}
        try:
            response = requests.get(get_github_api_url(), headers=self.headers, timeout=20)
            if response.status_code == 200:
                repo_data = response.json()
                return {
                    "id": repo_data.get("id"),
                    "name": repo_data.get("name"),
                    "full_name": repo_data.get("full_name"),
                    "description": repo_data.get("description"),
                    "private": repo_data.get("private"),
                    "default_branch": repo_data.get("default_branch"),
                    "language": repo_data.get("language"),
                    "languages_url": repo_data.get("languages_url"),
                    "stargazers_count": repo_data.get("stargazers_count"),
                    "forks_count": repo_data.get("forks_count"),
                    "open_issues_count": repo_data.get("open_issues_count"),
                    "created_at": repo_data.get("created_at"),
                    "updated_at": repo_data.get("updated_at"),
                    "pushed_at": repo_data.get("pushed_at"),
                    "size": repo_data.get("size"),
                    "owner": {
                        "login": repo_data.get("owner", {}).get("login"),
                        "avatar_url": repo_data.get("owner", {}).get("avatar_url"),
                    },
                }
            raise Exception(f"GitHub API Error: {response.status_code}")
        except Exception as e:
            raise Exception(f"Failed to fetch repository info: {str(e)}")

    def get_commits(
        self,
        since: Optional[datetime] = None,
        until: Optional[datetime] = None,
        branch: Optional[str] = None,
        limit: int = 100,
    ) -> List[Dict[str, Any]]:
        if not self._ok:
            return []
        try:
            url = f"{get_github_api_url()}/commits"
            ref = branch or self.get_default_branch()
            params = {
                "per_page": min(limit, github_settings.max_commits_per_fetch),
                "sha": ref,
            }
            if since:
                params["since"] = since.isoformat()
            if until:
                params["until"] = until.isoformat()

            response = requests.get(url, headers=self.headers, params=params, timeout=30)
            if response.status_code == 200:
                return self._process_commits(response.json())
            raise Exception(f"GitHub API Error: {response.status_code}")
        except Exception as e:
            raise Exception(f"Failed to fetch commits: {str(e)}")

    def get_commit_detail(self, sha: str) -> Optional[Dict[str, Any]]:
        """Single commit with stats and file list (REST: GET /commits/{sha})."""
        if not self._ok or not sha:
            return None
        try:
            r = requests.get(
                f"{get_github_api_url()}/commits/{sha}",
                headers=self.headers,
                timeout=30,
            )
            if r.status_code != 200:
                return None
            processed = self._process_commits([r.json()])
            return processed[0] if processed else None
        except Exception:
            return None

    def _process_commits(self, commits: List[Dict]) -> List[Dict[str, Any]]:
        processed_commits = []
        for commit in commits:
            commit_data = commit.get("commit", {})
            author = commit_data.get("author", {})
            stats = commit.get("stats") or {}
            files = commit.get("files") or []

            processed_commits.append(
                {
                    "sha": commit.get("sha"),
                    "author": {
                        "name": author.get("name"),
                        "email": author.get("email"),
                        "date": author.get("date"),
                    },
                    "message": commit_data.get("message"),
                    "stats": {
                        "additions": stats.get("additions", 0),
                        "deletions": stats.get("deletions", 0),
                        "total": stats.get("total", 0),
                    },
                    "files": [
                        {
                            "filename": file.get("filename"),
                            "status": file.get("status"),
                            "additions": file.get("additions", 0),
                            "deletions": file.get("deletions", 0),
                            "changes": file.get("changes", 0),
                            "patch": (file.get("patch") or "")[:2000],
                        }
                        for file in files
                    ],
                    "url": commit.get("html_url"),
                    "date": author.get("date"),
                }
            )
        return processed_commits

    def get_commit_analytics(self, days: int = 30) -> Dict[str, Any]:
        if not self._ok:
            return {
                "period_days": days,
                "total_commits": 0,
                "total_additions": 0,
                "total_deletions": 0,
                "net_changes": 0,
                "unique_authors": 0,
                "top_authors": [],
                "file_extensions": {},
                "daily_commits": {},
                "avg_commits_per_day": 0,
                "most_active_day": None,
            }
        since = datetime.utcnow() - timedelta(days=days)
        commits = self.get_commits(since=since, limit=github_settings.max_commits_per_fetch)

        total_commits = len(commits)
        total_additions = sum(c["stats"]["additions"] for c in commits)
        total_deletions = sum(c["stats"]["deletions"] for c in commits)

        author_stats: Dict[str, Any] = {}
        for commit in commits:
            author = commit["author"]["email"] or "unknown"
            if author not in author_stats:
                author_stats[author] = {
                    "name": commit["author"]["name"],
                    "commits": 0,
                    "additions": 0,
                    "deletions": 0,
                }
            author_stats[author]["commits"] += 1
            author_stats[author]["additions"] += commit["stats"]["additions"]
            author_stats[author]["deletions"] += commit["stats"]["deletions"]

        file_stats: Dict[str, Any] = {}
        for commit in commits:
            for file in commit["files"]:
                ext = file["filename"].split(".")[-1].lower() if "." in file["filename"] else "no-extension"
                if ext not in file_stats:
                    file_stats[ext] = {"files": 0, "additions": 0, "deletions": 0}
                file_stats[ext]["files"] += 1
                file_stats[ext]["additions"] += file["additions"]
                file_stats[ext]["deletions"] += file["deletions"]

        daily_commits: Dict[str, int] = {}
        for commit in commits:
            d = (commit.get("date") or "")[:10]
            if d:
                daily_commits[d] = daily_commits.get(d, 0) + 1

        return {
            "period_days": days,
            "total_commits": total_commits,
            "total_additions": total_additions,
            "total_deletions": total_deletions,
            "net_changes": total_additions - total_deletions,
            "unique_authors": len(author_stats),
            "top_authors": sorted(author_stats.values(), key=lambda x: x["commits"], reverse=True)[:5],
            "file_extensions": dict(sorted(file_stats.items(), key=lambda x: x[1]["files"], reverse=True)[:10]),
            "daily_commits": dict(sorted(daily_commits.items())),
            "avg_commits_per_day": total_commits / max(days, 1),
            "most_active_day": max(daily_commits.items(), key=lambda x: x[1]) if daily_commits else None,
        }

    def get_branches(self) -> List[Dict[str, Any]]:
        if not self._ok:
            return []
        try:
            response = requests.get(f"{get_github_api_url()}/branches", headers=self.headers, timeout=30)
            if response.status_code == 200:
                branches = response.json()
                default = self.get_default_branch()
                return [
                    {
                        "name": branch.get("name"),
                        "commit": {
                            "sha": branch.get("commit", {}).get("sha"),
                            "url": branch.get("commit", {}).get("url"),
                        },
                        "protected": branch.get("protected", False),
                        "default": branch.get("name") == default,
                    }
                    for branch in branches
                ]
            raise Exception(f"GitHub API Error: {response.status_code}")
        except Exception as e:
            raise Exception(f"Failed to fetch branches: {str(e)}")

    def get_pull_requests(self, state: str = "open", limit: int = 20) -> List[Dict[str, Any]]:
        if not self._ok:
            return []
        try:
            r = requests.get(
                f"{get_github_api_url()}/pulls",
                headers=self.headers,
                params={"state": state, "per_page": min(limit, 30)},
                timeout=30,
            )
            if r.status_code != 200:
                return []
            out = []
            for pr in r.json():
                out.append(
                    {
                        "number": pr.get("number"),
                        "title": pr.get("title"),
                        "state": pr.get("state"),
                        "user": (pr.get("user") or {}).get("login"),
                        "html_url": pr.get("html_url"),
                        "head": (pr.get("head") or {}).get("ref"),
                        "base": (pr.get("base") or {}).get("ref"),
                        "updated_at": pr.get("updated_at"),
                    }
                )
            return out
        except Exception:
            return []

    def get_contributors(self, limit: int = 30) -> List[Dict[str, Any]]:
        if not self._ok:
            return []
        try:
            r = requests.get(
                f"{get_github_api_url()}/contributors",
                headers=self.headers,
                params={"per_page": min(limit, 100)},
                timeout=30,
            )
            if r.status_code != 200:
                return []
            return [
                {
                    "login": c.get("login"),
                    "contributions": c.get("contributions"),
                    "avatar_url": c.get("avatar_url"),
                    "html_url": c.get("html_url"),
                }
                for c in r.json()
            ]
        except Exception:
            return []

    def get_default_branch(self) -> str:
        if not self._ok:
            return "main"
        try:
            response = requests.get(get_github_api_url(), headers=self.headers, timeout=15)
            if response.status_code == 200:
                return response.json().get("default_branch", "main")
            return "main"
        except Exception:
            return "main"

    def create_webhook(self, webhook_url: Optional[str] = None) -> Dict[str, Any]:
        if not self._ok:
            return {"success": False, "message": "GitHub not configured"}
        try:
            url = webhook_url or github_settings.webhook_url
            if not url:
                raise ValueError("Webhook URL not configured")

            payload = {
                "name": "web",
                "active": True,
                "events": github_settings.webhook_events,
                "config": {
                    "url": url,
                    "content_type": github_settings.webhook_content_type,
                    "secret": github_settings.webhook_secret or "",
                    "insecure_ssl": False,
                },
            }

            response = requests.post(f"{get_github_api_url()}/hooks", headers=self.headers, json=payload, timeout=20)
            if response.status_code == 201:
                webhook_data = response.json()
                return {
                    "success": True,
                    "webhook": {
                        "id": webhook_data.get("id"),
                        "url": webhook_data.get("config", {}).get("url"),
                        "events": webhook_data.get("events"),
                        "active": webhook_data.get("active"),
                        "created_at": webhook_data.get("created_at"),
                    },
                }
            return {
                "success": False,
                "error": f"Failed to create webhook: {response.status_code}",
                "message": response.text[:500],
            }
        except Exception as e:
            return {"success": False, "error": "Webhook creation failed", "message": str(e)}

    def list_webhooks(self) -> List[Dict[str, Any]]:
        if not self._ok:
            return []
        try:
            response = requests.get(f"{get_github_api_url()}/hooks", headers=self.headers, timeout=20)
            if response.status_code == 200:
                webhooks = response.json()
                return [
                    {
                        "id": webhook.get("id"),
                        "url": webhook.get("config", {}).get("url"),
                        "events": webhook.get("events"),
                        "active": webhook.get("active"),
                        "created_at": webhook.get("created_at"),
                        "updated_at": webhook.get("updated_at"),
                        "last_delivery": webhook.get("last_delivery"),
                    }
                    for webhook in webhooks
                ]
            raise Exception(f"GitHub API Error: {response.status_code}")
        except Exception as e:
            raise Exception(f"Failed to list webhooks: {str(e)}")

    def delete_webhook(self, webhook_id: int) -> Dict[str, Any]:
        if not self._ok:
            return {"success": False, "message": "GitHub not configured"}
        try:
            response = requests.delete(
                f"{get_github_api_url()}/hooks/{webhook_id}", headers=self.headers, timeout=20
            )
            if response.status_code == 204:
                return {"success": True, "message": "Webhook deleted successfully"}
            return {
                "success": False,
                "error": f"Failed to delete webhook: {response.status_code}",
                "message": response.text[:300],
            }
        except Exception as e:
            return {"success": False, "error": "Webhook deletion failed", "message": str(e)}

    def verify_webhook_signature(self, payload: bytes, signature: str) -> bool:
        secret = github_settings.webhook_secret
        if not secret:
            return False
        if not signature:
            return False
        expected = hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()
        return hmac.compare_digest(f"sha256={expected}", signature)

    def process_webhook_event(self, event_type: str, payload: Dict, db: Session) -> Dict[str, Any]:
        if not self._ok:
            return {"success": False, "message": "GitHub not configured"}
        try:
            repo = db.query(GitHubRepository).filter(
                GitHubRepository.repository_name == get_github_repo_full_name()
            ).first()

            if not repo:
                repo_info = self.get_repository_info()
                repo = GitHubRepository(
                    repository_name=repo_info["full_name"],
                    owner=repo_info["owner"]["login"],
                    branch=repo_info["default_branch"],
                    access_token=self.token,
                    webhook_secret=github_settings.webhook_secret,
                    is_active=True,
                )
                db.add(repo)
                db.commit()
                db.refresh(repo)

            sync_history = SyncHistory(
                repository_id=repo.id,
                sync_type="webhook",
                status="processing",
                started_at=datetime.utcnow(),
            )
            db.add(sync_history)
            db.commit()
            db.refresh(sync_history)

            if event_type == "push":
                result = self._process_push_event(payload, repo.id, db, sync_history.id)
            elif event_type == "pull_request":
                result = self._process_pull_request_event(payload, repo.id, db, sync_history.id)
            elif event_type == "issues":
                result = self._process_issues_event(payload, repo.id, db, sync_history.id)
            else:
                result = {"success": False, "message": f"Event type {event_type} not supported"}

            sync_history.status = "success" if result.get("success") else "failed"
            sync_history.completed_at = datetime.utcnow()
            sync_history.sync_data = result
            db.commit()

            return result

        except Exception as e:
            if "sync_history" in locals():
                sync_history.status = "failed"
                sync_history.error_message = str(e)
                sync_history.completed_at = datetime.utcnow()
                db.commit()
            return {"success": False, "error": str(e)}

    def _process_push_event(self, payload: Dict, repository_id: int, db: Session, sync_history_id: int) -> Dict[str, Any]:
        try:
            commits_data = payload.get("commits", [])
            commits_processed = 0
            files_processed = 0

            for commit_data in commits_data:
                commit = CommitLog(
                    repository_id=repository_id,
                    commit_hash=commit_data.get("id"),
                    author_name=commit_data.get("author", {}).get("name"),
                    author_email=commit_data.get("author", {}).get("email"),
                    message=commit_data.get("message"),
                    commit_timestamp=datetime.fromisoformat(
                        commit_data.get("timestamp", "").replace("Z", "+00:00")
                    ),
                    additions=len(commit_data.get("added", [])),
                    deletions=len(commit_data.get("removed", [])),
                    changed_files=len(commit_data.get("modified", []))
                    + len(commit_data.get("added", []))
                    + len(commit_data.get("removed", [])),
                    branch=payload.get("ref", "").replace("refs/heads/", ""),
                )
                db.add(commit)
                db.commit()
                db.refresh(commit)

                for file_path in commit_data.get("added", []):
                    db.add(
                        FileChange(
                            repository_id=repository_id,
                            commit_id=commit.id,
                            file_path=file_path,
                            file_name=file_path.split("/")[-1],
                            change_type="added",
                        )
                    )
                    files_processed += 1

                for file_path in commit_data.get("modified", []):
                    db.add(
                        FileChange(
                            repository_id=repository_id,
                            commit_id=commit.id,
                            file_path=file_path,
                            file_name=file_path.split("/")[-1],
                            change_type="modified",
                        )
                    )
                    files_processed += 1

                for file_path in commit_data.get("removed", []):
                    db.add(
                        FileChange(
                            repository_id=repository_id,
                            commit_id=commit.id,
                            file_path=file_path,
                            file_name=file_path.split("/")[-1],
                            change_type="deleted",
                        )
                    )
                    files_processed += 1

                commits_processed += 1

            return {
                "success": True,
                "event": "push",
                "commits_processed": commits_processed,
                "files_processed": files_processed,
                "branch": payload.get("ref", "").replace("refs/heads/", ""),
            }

        except Exception as e:
            return {"success": False, "error": str(e)}

    def _process_pull_request_event(self, payload: Dict, repository_id: int, db: Session, sync_history_id: int) -> Dict[str, Any]:
        return {"success": True, "event": "pull_request", "message": "PR event processed"}

    def _process_issues_event(self, payload: Dict, repository_id: int, db: Session, sync_history_id: int) -> Dict[str, Any]:
        return {"success": True, "event": "issues", "message": "Issues event processed"}


github_integration = GitHubIntegrationService()

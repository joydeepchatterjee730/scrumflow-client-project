"""
GitHub Configuration — reads GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO from .env
"""
from pydantic_settings import BaseSettings
from typing import Optional, List
from pathlib import Path


class GitHubSettings(BaseSettings):
    token: str = ""
    owner: str = ""
    repo: str = ""
    webhook_secret: Optional[str] = None
    webhook_url: Optional[str] = None

    api_base: str = "https://api.github.com"
    web_base: str = "https://github.com"

    webhook_events: List[str] = ["push", "pull_request", "issues", "release"]
    webhook_content_type: str = "json"

    rate_limit_per_hour: int = 5000
    cache_ttl_seconds: int = 300
    analytics_days: int = 30
    max_commits_per_fetch: int = 100

    class Config:
        env_file = Path(__file__).parent.parent / ".env"
        case_sensitive = False
        env_prefix = "GITHUB_"


github_settings = GitHubSettings()


def get_github_repo_full_name() -> str:
    return f"{github_settings.owner}/{github_settings.repo}".strip("/")


def get_github_api_url() -> str:
    return f"{github_settings.api_base}/repos/{get_github_repo_full_name()}"


def get_github_web_url() -> str:
    return f"{github_settings.web_base}/{get_github_repo_full_name()}"


def is_github_configured() -> bool:
    t = (github_settings.token or "").strip()
    o = (github_settings.owner or "").strip()
    r = (github_settings.repo or "").strip()
    if not t or len(t) < 8 or not o or not r:
        return False
    low = t.lower()
    if "your_github" in low or "github_pat_your" in low:
        return False
    return True

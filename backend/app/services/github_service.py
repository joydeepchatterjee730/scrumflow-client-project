"""
GitHub integration service for repository analysis and webhook handling
"""
import requests
import json
import re
from typing import Dict, List, Optional, Any
from sqlalchemy.orm import Session
from datetime import datetime
from app.models import ConnectedRepository, Commit, FileChange, ArchitectureSnapshot, ProjectMetric
from app.database import get_db

class GitHubService:
    """Service for GitHub repository integration and analysis"""
    
    def __init__(self, access_token: Optional[str] = None):
        self.access_token = access_token
        self.base_url = "https://api.github.com"
        self.headers = {
            "Accept": "application/vnd.github.v3+json",
            "User-Agent": "ScrumFlow-Integration"
        }
        if access_token:
            self.headers["Authorization"] = f"token {access_token}"
    
    def parse_repository_url(self, repo_url: str) -> Dict[str, str]:
        """Parse GitHub repository URL to extract owner and repo name"""
        # Handle various GitHub URL formats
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
    
    def validate_repository(self, repo_url: str, access_token: str) -> Dict[str, Any]:
        """Validate repository access and get basic info"""
        try:
            parsed = self.parse_repository_url(repo_url)
            self.access_token = access_token
            self.headers["Authorization"] = f"token {access_token}"
            
            response = requests.get(
                f"{self.base_url}/repos/{parsed['owner']}/{parsed['repo']}",
                headers=self.headers
            )
            
            if response.status_code == 200:
                repo_data = response.json()
                return {
                    "valid": True,
                    "owner": parsed["owner"],
                    "repo": parsed["repo"],
                    "name": repo_data["name"],
                    "description": repo_data.get("description", ""),
                    "default_branch": repo_data.get("default_branch", "main"),
                    "language": repo_data.get("language"),
                    "stars": repo_data.get("stargazers_count", 0),
                    "forks": repo_data.get("forks_count", 0)
                }
            else:
                return {"valid": False, "error": f"GitHub API Error: {response.status_code}"}
                
        except Exception as e:
            return {"valid": False, "error": str(e)}
    
    def get_commits(self, owner: str, repo: str, branch: str = "main", since: Optional[datetime] = None) -> List[Dict]:
        """Get recent commits from repository"""
        url = f"{self.base_url}/repos/{owner}/{repo}/commits"
        params = {"sha": branch, "per_page": 100}
        
        if since:
            params["since"] = since.isoformat()
        
        try:
            response = requests.get(url, headers=self.headers, params=params)
            if response.status_code == 200:
                commits = response.json()
                return self._process_commits(commits, owner, repo, branch)
            else:
                return []
        except Exception:
            return []
    
    def _process_commits(self, commits: List[Dict], owner: str, repo: str, branch: str) -> List[Dict]:
        """Process raw commit data from GitHub API"""
        processed_commits = []
        
        for commit in commits:
            commit_data = commit.get("commit", {})
            author = commit_data.get("author", {})
            stats = commit.get("stats", {})
            
            processed = {
                "hash": commit.get("sha", ""),
                "author_name": author.get("name", ""),
                "author_email": author.get("email", ""),
                "message": commit_data.get("message", ""),
                "date": author.get("date", ""),
                "additions": stats.get("additions", 0),
                "deletions": stats.get("deletions", 0),
                "changed_files": len(commit.get("files", [])),
                "branch": branch
            }
            processed_commits.append(processed)
        
        return processed_commits
    
    def get_file_changes(self, owner: str, repo: str, commit_hash: str) -> List[Dict]:
        """Get detailed file changes for a specific commit"""
        url = f"{self.base_url}/repos/{owner}/{repo}/commits/{commit_hash}"
        
        try:
            response = requests.get(url, headers=self.headers)
            if response.status_code == 200:
                commit_data = response.json()
                files = commit_data.get("files", [])
                return self._process_file_changes(files)
            else:
                return []
        except Exception:
            return []
    
    def _process_file_changes(self, files: List[Dict]) -> List[Dict]:
        """Process file change data and detect programming languages"""
        processed_files = []
        
        for file_data in files:
            change_type = "modified"
            if file_data.get("status") == "added":
                change_type = "added"
            elif file_data.get("status") == "removed":
                change_type = "deleted"
            elif file_data.get("status") == "renamed":
                change_type = "renamed"
            
            # Detect programming language from file extension
            filename = file_data.get("filename", "")
            language = self._detect_language(filename)
            
            processed = {
                "file_path": file_data.get("filename", ""),
                "file_name": filename.split("/")[-1] if filename else "",
                "change_type": change_type,
                "additions": file_data.get("additions", 0),
                "deletions": file_data.get("deletions", 0),
                "programming_language": language,
                "patch": file_data.get("patch", "")
            }
            processed_files.append(processed)
        
        return processed_files
    
    def _detect_language(self, filename: str) -> Optional[str]:
        """Detect programming language from file extension"""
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
            '.scala': 'Scala',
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
        
        # Get file extension
        parts = filename.split('.')
        if len(parts) > 1:
            ext = '.' + parts[-1].lower()
            return language_map.get(ext)
        
        return None
    
    def get_repository_tree(self, owner: str, repo: str, branch: str = "main") -> Dict[str, Any]:
        """Get repository file tree structure"""
        url = f"{self.base_url}/repos/{owner}/{repo}/git/trees/{branch}"
        params = {"recursive": "1"}
        
        try:
            response = requests.get(url, headers=self.headers, params=params)
            if response.status_code == 200:
                tree_data = response.json()
                return self._process_tree_structure(tree_data.get("tree", []))
            else:
                return {"tree": [], "error": f"API Error: {response.status_code}"}
        except Exception as e:
            return {"tree": [], "error": str(e)}
    
    def _process_tree_structure(self, tree_items: List[Dict]) -> Dict[str, Any]:
        """Process raw tree data into hierarchical structure"""
        folders = {}
        files = []
        
        for item in tree_items:
            path = item.get("path", "")
            name = path.split("/")[-1]
            item_type = item.get("type", "")
            
            if item_type == "tree":
                # It's a folder
                parts = path.split("/")
                current_level = folders
                
                for part in parts[:-1]:
                    if part not in current_level:
                        current_level[part] = {}
                    current_level = current_level[part]
                
                current_level[parts[-1]] = {
                    "type": "folder",
                    "path": path,
                    "size": item.get("size", 0)
                }
            else:
                # It's a file
                files.append({
                    "name": name,
                    "path": path,
                    "size": item.get("size", 0),
                    "language": self._detect_language(name),
                    "sha": item.get("sha", "")
                })
        
        return {
            "folders": folders,
            "files": files,
            "total_files": len(files),
            "total_folders": len(folders)
        }
    
    def detect_tech_stack(self, owner: str, repo: str) -> List[str]:
        """Detect technology stack from repository"""
        tech_stack = []
        
        try:
            # Check repository languages
            lang_url = f"{self.base_url}/repos/{owner}/{repo}/languages"
            response = requests.get(lang_url, headers=self.headers)
            
            if response.status_code == 200:
                languages = response.json()
                tech_stack.extend(languages.keys())
            
            # Check for package.json (Node.js)
            package_url = f"{self.base_url}/repos/{owner}/{repo}/contents/package.json"
            response = requests.get(package_url, headers=self.headers)
            
            if response.status_code == 200:
                tech_stack.append("Node.js")
                tech_stack.append("npm")
            
            # Check for requirements.txt (Python)
            req_url = f"{self.base_url}/repos/{owner}/{repo}/contents/requirements.txt"
            response = requests.get(req_url, headers=self.headers)
            
            if response.status_code == 200:
                tech_stack.append("Python")
                tech_stack.append("pip")
            
            # Check for Dockerfile
            docker_url = f"{self.base_url}/repos/{owner}/{repo}/contents/Dockerfile"
            response = requests.get(docker_url, headers=self.headers)
            
            if response.status_code == 200:
                tech_stack.append("Docker")
            
            # Check for docker-compose.yml
            compose_url = f"{self.base_url}/repos/{owner}/{repo}/contents/docker-compose.yml"
            response = requests.get(compose_url, headers=self.headers)
            
            if response.status_code == 200:
                tech_stack.append("Docker Compose")
            
            # Remove duplicates and return
            return list(set(tech_stack))
            
        except Exception:
            return []
    
    def create_webhook(self, owner: str, repo: str, webhook_url: str, secret: str) -> Dict[str, Any]:
        """Create webhook for repository"""
        url = f"{self.base_url}/repos/{owner}/{repo}/hooks"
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
            response = requests.post(url, headers=self.headers, json=payload)
            if response.status_code == 201:
                return {"success": True, "webhook": response.json()}
            else:
                return {"success": False, "error": response.text}
        except Exception as e:
            return {"success": False, "error": str(e)}
    
    def analyze_architecture(self, owner: str, repo: str, branch: str = "main") -> Dict[str, Any]:
        """Analyze repository architecture and generate visualization data"""
        tree_data = self.get_repository_tree(owner, repo, branch)
        tech_stack = self.detect_tech_stack(owner, repo)
        
        # Generate architecture diagram data for Mermaid.js
        architecture = self._generate_architecture_diagram(tree_data, tech_stack)
        
        return {
            "tree": tree_data,
            "tech_stack": tech_stack,
            "architecture": architecture,
            "analyzed_at": datetime.utcnow().isoformat()
        }
    
    def _generate_architecture_diagram(self, tree_data: Dict, tech_stack: List[str]) -> Dict[str, Any]:
        """Generate Mermaid.js compatible architecture diagram"""
        # This is a simplified version - in production, you'd use more sophisticated analysis
        diagram = {
            "mermaid": {
                "graph TD": [
                    "A[Frontend] --> B[Backend API]",
                    "B --> C[Database]",
                    "B --> D[External Services]"
                ]
            },
            "components": {
                "frontend": self._find_frontend_components(tree_data),
                "backend": self._find_backend_components(tree_data),
                "database": self._find_database_components(tech_stack),
                "infrastructure": self._find_infrastructure_components(tech_stack)
            }
        }
        
        return diagram
    
    def _find_frontend_components(self, tree_data: Dict) -> List[str]:
        """Find frontend-related files and folders"""
        frontend_patterns = ["src/", "public/", "client/", "ui/", "components/"]
        components = []
        
        for folder in frontend_patterns:
            if folder in tree_data.get("folders", {}):
                components.append(folder)
        
        # Check for frontend files
        frontend_files = ["package.json", "index.html", "App.js", "App.tsx", "main.js", "main.ts"]
        files = tree_data.get("files", [])
        
        for file_info in files:
            if file_info["name"] in frontend_files:
                components.append(file_info["name"])
        
        return components
    
    def _find_backend_components(self, tree_data: Dict) -> List[str]:
        """Find backend-related files and folders"""
        backend_patterns = ["api/", "server/", "backend/", "src/api/", "routes/", "controllers/"]
        components = []
        
        for folder in backend_patterns:
            if folder in tree_data.get("folders", {}):
                components.append(folder)
        
        # Check for backend files
        backend_files = ["app.py", "server.js", "main.py", "index.js", "requirements.txt"]
        files = tree_data.get("files", [])
        
        for file_info in files:
            if file_info["name"] in backend_files:
                components.append(file_info["name"])
        
        return components
    
    def _find_database_components(self, tech_stack: List[str]) -> List[str]:
        """Find database-related technologies"""
        database_tech = ["MySQL", "PostgreSQL", "MongoDB", "Redis", "SQLite", "Prisma", "SQLAlchemy"]
        return [tech for tech in tech_stack if tech in database_tech]
    
    def _find_infrastructure_components(self, tech_stack: List[str]) -> List[str]:
        """Find infrastructure-related technologies"""
        infra_tech = ["Docker", "Kubernetes", "AWS", "Azure", "GCP", "Nginx", "CI/CD"]
        return [tech for tech in tech_stack if tech in infra_tech]
    
    def calculate_metrics(self, owner: str, repo: str, commits: List[Dict]) -> Dict[str, Any]:
        """Calculate project metrics from commit data"""
        if not commits:
            return {}
        
        # Basic metrics
        total_commits = len(commits)
        total_additions = sum(commit.get("additions", 0) for commit in commits)
        total_deletions = sum(commit.get("deletions", 0) for commit in commits)
        
        # Contributors
        contributors = set()
        for commit in commits:
            contributors.add(commit.get("author_email", ""))
        
        # Commit frequency (last 30 days)
        recent_commits = [
            commit for commit in commits 
            if datetime.fromisoformat(commit.get("date", "").replace("Z", "+00:00")) 
            > datetime.utcnow().replace(tzinfo=None) - timedelta(days=30)
        ]
        
        # Language distribution
        languages = {}
        for commit in commits:
            # This would need file change data for accurate language detection
            pass
        
        return {
            "total_commits": total_commits,
            "total_additions": total_additions,
            "total_deletions": total_deletions,
            "total_contributors": len(contributors),
            "recent_commits_30d": len(recent_commits),
            "avg_commits_per_day": total_commits / max(1, (datetime.utcnow() - datetime.fromisoformat(commits[-1].get("date", "").replace("Z", "+00:00"))).days),
            "language_distribution": languages,
            "calculated_at": datetime.utcnow().isoformat()
        }

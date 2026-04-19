#!/usr/bin/env python3
"""
Test script for GitHub configuration
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

try:
    from app.config_github import github_settings, is_github_configured, get_github_repo_full_name

    print("=== GitHub Configuration Test ===")
    tok = (github_settings.token or "").strip()
    print(f"GitHub Token: {tok[:20]}..." if len(tok) > 20 else f"GitHub Token: {tok!r}")
    print(f"GitHub Owner: {github_settings.owner!r}")
    print(f"GitHub Repo: {github_settings.repo!r}")
    print(f"Repository Full Name: {get_github_repo_full_name()}")
    print(f"Is Configured: {is_github_configured()}")

    if is_github_configured():
        print("\n=== Testing GitHub API Connection ===")
        try:
            import requests

            headers = {
                "Authorization": f"token {github_settings.token}",
                "Accept": "application/vnd.github.v3+json",
                "User-Agent": "ScrumFlow-GitHub-Test",
            }
            
            # Test user info
            response = requests.get("https://api.github.com/user", headers=headers)
            if response.status_code == 200:
                user_data = response.json()
                print(f"Authenticated as: {user_data.get('login')} ({user_data.get('name')})")
            else:
                print(f"User authentication failed: {response.status_code}")
            
            # Test repository access
            repo_url = f"https://api.github.com/repos/{get_github_repo_full_name()}"
            response = requests.get(repo_url, headers=headers)
            if response.status_code == 200:
                repo_data = response.json()
                print(f"Repository: {repo_data.get('full_name')}")
                print(f"Description: {repo_data.get('description', 'No description')}")
                print(f"Language: {repo_data.get('language', 'Unknown')}")
                print(f"Stars: {repo_data.get('stargazers_count', 0)}")
                print(f"Forks: {repo_data.get('forks_count', 0)}")
                print(f"Default Branch: {repo_data.get('default_branch', 'main')}")
            else:
                print(f"Repository access failed: {response.status_code}")
                print(f"Error: {response.text}")
                
        except Exception as e:
            print(f"API test failed: {str(e)}")
    else:
        print("\n=== Configuration Issues ===")
        if not tok:
            print("Missing GitHub token (GITHUB_TOKEN)")
        elif len(tok) <= 10:
            print("GitHub token too short")
        if not (github_settings.owner or "").strip():
            print("Missing GitHub owner (GITHUB_OWNER)")
        if not (github_settings.repo or "").strip():
            print("Missing GitHub repository (GITHUB_REPO)")
            
except ImportError as e:
    print(f"Import error: {str(e)}")
    print("Make sure all dependencies are installed: pip install pydantic-settings requests")
except Exception as e:
    print(f"Configuration error: {str(e)}")

print("\n=== Test Complete ===")

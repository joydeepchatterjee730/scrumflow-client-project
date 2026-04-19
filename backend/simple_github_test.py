#!/usr/bin/env python3
"""
Simple test for GitHub configuration using direct .env reading
"""
import os
from pathlib import Path
import requests

# Read .env file directly
env_path = Path(__file__).parent / ".env"
env_vars = {}

if env_path.exists():
    with open(env_path, 'r') as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                key, value = line.split('=', 1)
                env_vars[key.strip()] = value.strip()

print("=== GitHub Configuration Test ===")
print(f".env file found: {env_path.exists()}")

# Get GitHub credentials
github_token = env_vars.get('GITHUB_TOKEN')
github_owner = env_vars.get('GITHUB_OWNER')
github_repo = env_vars.get('GITHUB_REPO')

print(f"GitHub Token: {github_token[:20]}..." if github_token and len(github_token) > 20 else f"GitHub Token: {github_token}")
print(f"GitHub Owner: {github_owner}")
print(f"GitHub Repo: {github_repo}")

# Validate configuration
is_configured = (
    github_token and
    len(github_token) > 10 and
    github_token.startswith("github_pat_") and
    github_owner and
    github_repo
)

print(f"Is Configured: {is_configured}")

if is_configured:
    print("\n=== Testing GitHub API Connection ===")
    try:
        headers = {
            "Authorization": f"token {github_token}",
            "Accept": "application/vnd.github.v3+json",
            "User-Agent": "ScrumFlow-GitHub-Test"
        }
        
        # Test user info
        response = requests.get("https://api.github.com/user", headers=headers)
        if response.status_code == 200:
            user_data = response.json()
            print(f"Authenticated as: {user_data.get('login')} ({user_data.get('name')})")
        else:
            print(f"User authentication failed: {response.status_code}")
        
        # Test repository access
        repo_full_name = f"{github_owner}/{github_repo}"
        repo_url = f"https://api.github.com/repos/{repo_full_name}"
        response = requests.get(repo_url, headers=headers)
        if response.status_code == 200:
            repo_data = response.json()
            print(f"Repository: {repo_data.get('full_name')}")
            print(f"Description: {repo_data.get('description', 'No description')}")
            print(f"Language: {repo_data.get('language', 'Unknown')}")
            print(f"Stars: {repo_data.get('stargazers_count', 0)}")
            print(f"Forks: {repo_data.get('forks_count', 0)}")
            print(f"Default Branch: {repo_data.get('default_branch', 'main')}")
            print(f"Open Issues: {repo_data.get('open_issues_count', 0)}")
            print(f"Created: {repo_data.get('created_at', 'Unknown')}")
            
            # Test commits endpoint
            commits_url = f"https://api.github.com/repos/{repo_full_name}/commits"
            response = requests.get(commits_url, headers=headers, params={"per_page": 5})
            if response.status_code == 200:
                commits = response.json()
                print(f"\nRecent Commits ({len(commits)}):")
                for i, commit in enumerate(commits[:3]):
                    commit_data = commit.get('commit', {})
                    author = commit_data.get('author', {})
                    print(f"  {i+1}. {author.get('name', 'Unknown')}: {commit_data.get('message', 'No message')[:50]}...")
            else:
                print(f"Commits access failed: {response.status_code}")
                
        else:
            print(f"Repository access failed: {response.status_code}")
            print(f"Error: {response.text}")
            
    except Exception as e:
        print(f"API test failed: {str(e)}")
else:
    print("\n=== Configuration Issues ===")
    if not github_token:
        print("Missing GitHub token")
    elif not github_token.startswith("github_pat_"):
        print("Invalid GitHub token format (should start with 'github_pat_')")
    elif len(github_token) <= 10:
        print("GitHub token too short")
    if not github_owner:
        print("Missing GitHub owner")
    if not github_repo:
        print("Missing GitHub repository")

print("\n=== Test Complete ===")

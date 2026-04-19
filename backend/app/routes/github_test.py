"""
GitHub Integration Test Routes
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.routes.auth import get_current_user
from app.services.github_integration import github_integration
from app.config_github import is_github_configured

router = APIRouter()

@router.get("/test-connection")
async def test_github_connection():
    """Test GitHub API connection and configuration"""
    try:
        # Check if GitHub is configured
        if not is_github_configured():
            return {
                "success": False,
                "error": "GitHub not configured",
                "message": "Please check your .env file for GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO"
            }
        
        # Test connection
        connection_result = github_integration.test_connection()
        
        if connection_result.get("success"):
            # Get repository info
            try:
                repo_info = github_integration.get_repository_info()
                return {
                    "success": True,
                    "connection": connection_result,
                    "repository": repo_info,
                    "message": "GitHub integration is working correctly!"
                }
            except Exception as e:
                return {
                    "success": False,
                    "connection": connection_result,
                    "repository_error": str(e),
                    "message": "Connection successful but repository access failed"
                }
        else:
            return {
                "success": False,
                "error": connection_result.get("error"),
                "message": "GitHub connection failed"
            }
            
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "message": "Failed to test GitHub integration"
        }

@router.get("/test-analytics")
async def test_github_analytics():
    """Test GitHub analytics functionality"""
    try:
        if not is_github_configured():
            raise HTTPException(status_code=400, detail="GitHub not configured")
        
        # Get analytics for last 7 days
        analytics = github_integration.get_commit_analytics(days=7)
        
        return {
            "success": True,
            "analytics": analytics,
            "message": "Analytics test successful!"
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "message": "Analytics test failed"
        }

@router.get("/test-webhook")
async def test_webhook_creation():
    """Test webhook creation"""
    try:
        if not is_github_configured():
            raise HTTPException(status_code=400, detail="GitHub not configured")
        
        # List existing webhooks
        webhooks = github_integration.list_webhooks()
        
        return {
            "success": True,
            "webhooks": webhooks,
            "message": f"Found {len(webhooks)} existing webhooks"
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "message": "Webhook test failed"
        }

@router.get("/test-branches")
async def test_branch_access():
    """Test branch access"""
    try:
        if not is_github_configured():
            raise HTTPException(status_code=400, detail="GitHub not configured")
        
        branches = github_integration.get_branches()
        
        return {
            "success": True,
            "branches": branches,
            "total_branches": len(branches),
            "default_branch": next((b for b in branches if b.get("default")), None),
            "message": "Branch access test successful!"
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "message": "Branch access test failed"
        }

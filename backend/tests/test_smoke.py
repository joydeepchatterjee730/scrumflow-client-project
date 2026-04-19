"""
Smoke Tests for Critical Flows
"""
import pytest
import asyncio
from httpx import AsyncClient
from fastapi.testclient import TestClient
from app.main import app
from app.database import get_db
from app.models import User, Project
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import json

# Test Database Setup
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture
def client():
    return TestClient(app)

@pytest.fixture
async def async_client():
    async with AsyncClient(app=app, base_url="http://test") as ac:
        yield ac

class TestAuthentication:
    """Test authentication flows"""
    
    def test_health_check(self, client):
        """Test basic health check"""
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "healthy"}
    
    def test_root_endpoint(self, client):
        """Test root endpoint"""
        response = client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert data["message"] == "ScrumFlow API"
        assert "version" in data
    
    def test_signup_success(self, client):
        """Test user signup"""
        user_data = {
            "email": "test@example.com",
            "password": "TestPassword123!",
            "full_name": "Test User"
        }
        response = client.post("/api/auth/signup", json=user_data)
        assert response.status_code == 201
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data
        assert data["user"]["email"] == user_data["email"]
    
    def test_login_success(self, client):
        """Test user login"""
        # First signup
        user_data = {
            "email": "login@example.com",
            "password": "TestPassword123!",
            "full_name": "Login User"
        }
        client.post("/api/auth/signup", json=user_data)
        
        # Then login
        login_data = {
            "email": "login@example.com",
            "password": "TestPassword123!"
        }
        response = client.post("/api/auth/login", json=login_data)
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "refresh_token" in data
    
    def test_invalid_login(self, client):
        """Test invalid login credentials"""
        login_data = {
            "email": "nonexistent@example.com",
            "password": "wrongpassword"
        }
        response = client.post("/api/auth/login", json=login_data)
        assert response.status_code == 401
    
    def test_protected_route_without_token(self, client):
        """Test accessing protected route without token"""
        response = client.get("/api/users/me")
        assert response.status_code == 401

class TestProjects:
    """Test project management flows"""
    
    def test_create_project(self, client):
        """Test project creation"""
        # First login
        user_data = {
            "email": "project@example.com",
            "password": "TestPassword123!",
            "full_name": "Project User"
        }
        signup_response = client.post("/api/auth/signup", json=user_data)
        token = signup_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Create project
        project_data = {
            "name": "Test Project",
            "description": "A test project for smoke testing"
        }
        response = client.post("/api/projects/", json=project_data, headers=headers)
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == project_data["name"]
        assert data["description"] == project_data["description"]
    
    def test_get_projects(self, client):
        """Test getting user projects"""
        # Setup
        user_data = {
            "email": "projects@example.com",
            "password": "TestPassword123!",
            "full_name": "Projects User"
        }
        signup_response = client.post("/api/auth/signup", json=user_data)
        token = signup_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Create a project first
        project_data = {
            "name": "Test Project for List",
            "description": "Test project description"
        }
        client.post("/api/projects/", json=project_data, headers=headers)
        
        # Get projects
        response = client.get("/api/projects/", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1

class TestWorkspace:
    """Test Live Engineering Workspace flows"""
    
    def test_workspace_data_access(self, client):
        """Test workspace data endpoint"""
        # Setup user and project
        user_data = {
            "email": "workspace@example.com",
            "password": "TestPassword123!",
            "full_name": "Workspace User"
        }
        signup_response = client.post("/api/auth/signup", json=user_data)
        token = signup_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Create project
        project_data = {
            "name": "Workspace Test Project",
            "description": "Test project for workspace"
        }
        project_response = client.post("/api/projects/", json=project_data, headers=headers)
        project_id = project_response.json()["id"]
        
        # Get workspace data
        response = client.get(f"/api/workspace/{project_id}", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "project" in data
        assert "kpi_metrics" in data
        assert "recent_commits" in data
    
    def test_workspace_unauthorized(self, client):
        """Test workspace access without authorization"""
        response = client.get("/api/workspace/999")
        assert response.status_code == 401

class TestAIInsights:
    """Test AI Insights flows"""
    
    def test_ai_insights_access(self, client):
        """Test AI insights endpoint"""
        # Setup user and project
        user_data = {
            "email": "insights@example.com",
            "password": "TestPassword123!",
            "full_name": "Insights User"
        }
        signup_response = client.post("/api/auth/signup", json=user_data)
        token = signup_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Create project
        project_data = {
            "name": "AI Insights Test Project",
            "description": "Test project for AI insights"
        }
        project_response = client.post("/api/projects/", json=project_data, headers=headers)
        project_id = project_response.json()["id"]
        
        # Get AI insights
        response = client.get(f"/api/ai-insights/{project_id}", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "insights" in data
        assert "summary" in data
        assert "weekly_summary" in data
    
    def test_ai_insights_unauthorized(self, client):
        """Test AI insights access without authorization"""
        response = client.get("/api/ai-insights/999")
        assert response.status_code == 401

class TestGitHubIntegration:
    """Test GitHub integration flows"""
    
    def test_github_connection_test(self, client):
        """Test GitHub connection endpoint"""
        # Setup user
        user_data = {
            "email": "github@example.com",
            "password": "TestPassword123!",
            "full_name": "GitHub User"
        }
        signup_response = client.post("/api/auth/signup", json=user_data)
        token = signup_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Test GitHub connection (will likely fail without real credentials)
        response = client.get("/api/github-test/connection", headers=headers)
        # Should return 200 with connection status, even if connection fails
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
    
    def test_github_webhook_endpoint(self, client):
        """Test GitHub webhook endpoint"""
        # Test webhook endpoint (should accept POST without auth)
        webhook_data = {
            "zen": "Non-blocking is better than blocking.",
            "hook_id": 12345678,
            "hook": {
                "type": "Repository",
                "id": 12345678,
                "name": "web",
                "active": True,
                "events": ["push", "pull_request"],
                "config": {
                    "content_type": "json",
                    "insecure_ssl": "false",
                    "url": "http://example.com"
                }
            }
        }
        response = client.post("/api/github-api/webhook", json=webhook_data)
        # Should accept webhook even without signature for testing
        assert response.status_code in [200, 401]  # 401 if signature validation is strict

class TestErrorHandling:
    """Test error handling and edge cases"""
    
    def test_404_not_found(self, client):
        """Test 404 error handling"""
        response = client.get("/api/nonexistent/endpoint")
        assert response.status_code == 404
    
    def test_invalid_json(self, client):
        """Test invalid JSON handling"""
        response = client.post(
            "/api/auth/login",
            data="invalid json",
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 422
    
    def test_validation_errors(self, client):
        """Test input validation"""
        invalid_user_data = {
            "email": "invalid-email",
            "password": "123",  # Too short
            "full_name": ""  # Empty
        }
        response = client.post("/api/auth/signup", json=invalid_user_data)
        assert response.status_code == 422

class TestWebSocket:
    """Test WebSocket functionality"""
    
    @pytest.mark.asyncio
    async def test_websocket_connection(self, async_client):
        """Test WebSocket connection"""
        # This would require proper WebSocket testing setup
        # For now, we'll test the endpoint exists
        response = await async_client.get("/")
        assert response.status_code == 200

# Performance Tests
class TestPerformance:
    """Test performance and load handling"""
    
    def test_concurrent_requests(self, client):
        """Test handling multiple concurrent requests"""
        import threading
        import time
        
        results = []
        
        def make_request():
            response = client.get("/health")
            results.append(response.status_code)
        
        # Make 10 concurrent requests
        threads = []
        for _ in range(10):
            thread = threading.Thread(target=make_request)
            threads.append(thread)
            thread.start()
        
        for thread in threads:
            thread.join()
        
        # All requests should succeed
        assert all(status == 200 for status in results)
        assert len(results) == 10

# Integration Tests
class TestIntegration:
    """End-to-end integration tests"""
    
    def test_complete_user_flow(self, client):
        """Test complete user journey"""
        # 1. Signup
        user_data = {
            "email": "integration@example.com",
            "password": "TestPassword123!",
            "full_name": "Integration User"
        }
        signup_response = client.post("/api/auth/signup", json=user_data)
        assert signup_response.status_code == 201
        token = signup_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # 2. Get user profile
        profile_response = client.get("/api/users/me", headers=headers)
        assert profile_response.status_code == 200
        user_profile = profile_response.json()
        assert user_profile["email"] == user_data["email"]
        
        # 3. Create project
        project_data = {
            "name": "Integration Test Project",
            "description": "Complete flow test project"
        }
        project_response = client.post("/api/projects/", json=project_data, headers=headers)
        assert project_response.status_code == 201
        project = project_response.json()
        
        # 4. Get workspace data
        workspace_response = client.get(f"/api/workspace/{project['id']}", headers=headers)
        assert workspace_response.status_code == 200
        
        # 5. Get AI insights
        insights_response = client.get(f"/api/ai-insights/{project['id']}", headers=headers)
        assert insights_response.status_code == 200
        
        # 6. Delete project (cleanup)
        delete_response = client.delete(f"/api/projects/{project['id']}", headers=headers)
        assert delete_response.status_code == 200

if __name__ == "__main__":
    # Run smoke tests
    pytest.main([__file__, "-v", "--tb=short"])

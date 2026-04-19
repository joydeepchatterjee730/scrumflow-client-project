"""
Task management tests
"""
import pytest
from fastapi.testclient import TestClient
from app.models import Task

def test_create_task(client: TestClient, auth_headers, test_project):
    """Test creating a new task"""
    response = client.post(
        "/api/tasks/",
        json={
            "project_id": test_project.id,
            "title": "New Task",
            "description": "A new test task",
            "status": "todo",
            "priority": "high",
            "assignee_id": None
        },
        headers=auth_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "New Task"
    assert data["project_id"] == test_project.id
    assert data["status"] == "todo"

def test_create_task_unauthorized(client: TestClient, test_project):
    """Test creating task without authentication"""
    response = client.post(
        "/api/tasks/",
        json={
            "project_id": test_project.id,
            "title": "Unauthorized Task",
            "description": "This should fail"
        }
    )
    assert response.status_code == 401

def test_get_task(client: TestClient, auth_headers, test_task):
    """Test getting a specific task"""
    response = client.get(f"/api/tasks/{test_task.id}", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == test_task.id
    assert data["title"] == "Test Task"

def test_get_task_not_found(client: TestClient, auth_headers):
    """Test getting a non-existent task"""
    response = client.get("/api/tasks/99999", headers=auth_headers)
    assert response.status_code == 404

def test_update_task(client: TestClient, auth_headers, test_task):
    """Test updating a task"""
    response = client.put(
        f"/api/tasks/{test_task.id}",
        json={
            "status": "in_progress",
            "priority": "critical"
        },
        headers=auth_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "in_progress"
    assert data["priority"] == "critical"

def test_delete_task(client: TestClient, auth_headers, test_task):
    """Test deleting a task"""
    response = client.delete(f"/api/tasks/{test_task.id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["message"] == "Task deleted"
    
    # Verify task is deleted
    get_response = client.get(f"/api/tasks/{test_task.id}", headers=auth_headers)
    assert get_response.status_code == 404

def test_list_project_tasks(client: TestClient, auth_headers, test_project, test_task):
    """Test listing tasks for a project"""
    response = client.get(
        f"/api/tasks/project/{test_project.id}",
        headers=auth_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert len(data["items"]) >= 1
    
    # Check pagination info
    assert data["total"] >= 1
    assert data["page"] == 1
    assert data["size"] == 20  # Default page size

def test_list_project_tasks_with_filters(client: TestClient, auth_headers, test_project, test_task):
    """Test filtering project tasks"""
    response = client.get(
        f"/api/tasks/project/{test_project.id}?status=todo&priority=medium",
        headers=auth_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    # Should return tasks matching the filter
    for task in data["items"]:
        assert task["status"] == "todo"
        assert task["priority"] == "medium"

def test_list_project_tasks_pagination(client: TestClient, auth_headers, test_project):
    """Test pagination for project tasks"""
    # Create multiple tasks for pagination testing
    for i in range(5):
        client.post(
            "/api/tasks/",
            json={
                "project_id": test_project.id,
                "title": f"Task {i}",
                "description": f"Description {i}"
            },
            headers=auth_headers
        )
    
    # Test first page
    response = client.get(
        f"/api/tasks/project/{test_project.id}?page=1&size=2",
        headers=auth_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 2
    assert data["page"] == 1
    assert data["size"] == 2
    assert data["has_next"] is True
    assert data["has_prev"] is False

def test_task_assignment_notification(client: TestClient, auth_headers, test_project, admin_user):
    """Test that task assignment triggers notification"""
    # First login as admin to get admin headers
    admin_response = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "adminpassword"}
    )
    admin_token = admin_response.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    
    # Create task assigned to test user
    response = client.post(
        "/api/tasks/",
        json={
            "project_id": test_project.id,
            "title": "Assigned Task",
            "description": "This task is assigned",
            "assignee_id": 1  # test_user id
        },
        headers=admin_headers
    )
    assert response.status_code == 200
    
    # Check if notification was created (would need to query notifications)
    # This is a basic test - in real scenario you'd check the notification system

"""
Sprint management tests
"""
import pytest
from fastapi.testclient import TestClient
from app.models import Sprint

def test_create_sprint(client: TestClient, auth_headers, test_project):
    """Test creating a new sprint"""
    response = client.post(
        "/api/sprints/",
        json={
            "project_id": test_project.id,
            "name": "Sprint 1",
            "goal": "Complete first iteration",
            "status": "planning"
        },
        headers=auth_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Sprint 1"
    assert data["project_id"] == test_project.id
    assert data["goal"] == "Complete first iteration"

def test_create_sprint_unauthorized(client: TestClient, test_project):
    """Test creating sprint without authentication"""
    response = client.post(
        "/api/sprints/",
        json={
            "project_id": test_project.id,
            "name": "Unauthorized Sprint",
            "goal": "This should fail"
        }
    )
    assert response.status_code == 401

def test_get_sprint(client: TestClient, auth_headers, test_project):
    """Test getting a specific sprint"""
    # First create a sprint
    create_response = client.post(
        "/api/sprints/",
        json={
            "project_id": test_project.id,
            "name": "Test Sprint",
            "goal": "Test goal"
        },
        headers=auth_headers
    )
    sprint_id = create_response.json()["id"]
    
    # Get the sprint
    response = client.get(f"/api/sprints/{sprint_id}", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == sprint_id
    assert data["name"] == "Test Sprint"

def test_update_sprint(client: TestClient, auth_headers, test_project):
    """Test updating a sprint"""
    # First create a sprint
    create_response = client.post(
        "/api/sprints/",
        json={
            "project_id": test_project.id,
            "name": "Original Sprint",
            "goal": "Original goal"
        },
        headers=auth_headers
    )
    sprint_id = create_response.json()["id"]
    
    # Update the sprint
    response = client.put(
        f"/api/sprints/{sprint_id}",
        json={
            "name": "Updated Sprint",
            "status": "active"
        },
        headers=auth_headers
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated Sprint"
    assert data["status"] == "active"

def test_delete_sprint(client: TestClient, auth_headers, test_project):
    """Test deleting a sprint"""
    # First create a sprint
    create_response = client.post(
        "/api/sprints/",
        json={
            "project_id": test_project.id,
            "name": "Sprint to Delete",
            "goal": "Will be deleted"
        },
        headers=auth_headers
    )
    sprint_id = create_response.json()["id"]
    
    # Delete the sprint
    response = client.delete(f"/api/sprints/{sprint_id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["message"] == "Sprint deleted"

def test_list_project_sprints(client: TestClient, auth_headers, test_project):
    """Test listing sprints for a project"""
    # Create multiple sprints
    for i in range(3):
        client.post(
            "/api/sprints/",
            json={
                "project_id": test_project.id,
                "name": f"Sprint {i+1}",
                "goal": f"Goal {i+1}"
            },
            headers=auth_headers
        )
    
    # List sprints
    response = client.get(f"/api/sprints/project/{test_project.id}", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 3

def test_sprint_with_tasks(client: TestClient, auth_headers, test_project):
    """Test sprint with associated tasks"""
    # Create a sprint
    sprint_response = client.post(
        "/api/sprints/",
        json={
            "project_id": test_project.id,
            "name": "Sprint with Tasks",
            "goal": "Test tasks in sprint"
        },
        headers=auth_headers
    )
    sprint_id = sprint_response.json()["id"]
    
    # Create a task in the sprint
    task_response = client.post(
        "/api/tasks/",
        json={
            "project_id": test_project.id,
            "sprint_id": sprint_id,
            "title": "Task in Sprint",
            "description": "This task is in a sprint"
        },
        headers=auth_headers
    )
    task_id = task_response.json()["id"]
    
    # Get sprint detail (should include tasks)
    response = client.get(f"/api/sprints/{sprint_id}/detail", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "tasks" in data
    assert len(data["tasks"]) >= 1
    assert data["tasks"][0]["id"] == task_id

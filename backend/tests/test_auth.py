"""
Authentication tests
"""
import pytest
from fastapi.testclient import TestClient
from app.models import User

def test_register_user(client: TestClient):
    """Test user registration"""
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "New User",
            "email": "newuser@example.com",
            "password": "newpassword",
            "role": "developer"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["token_type"] == "bearer"
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["user"]["email"] == "newuser@example.com"

def test_register_duplicate_email(client: TestClient, test_user):
    """Test registration with duplicate email"""
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Duplicate User",
            "email": "test@example.com",
            "password": "password",
            "role": "developer"
        }
    )
    assert response.status_code == 400
    assert "already registered" in response.json()["detail"]

def test_login_success(client: TestClient, test_user):
    """Test successful login"""
    response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "testpassword"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["token_type"] == "bearer"
    assert "access_token" in data
    assert "refresh_token" in data

def test_login_invalid_credentials(client: TestClient):
    """Test login with invalid credentials"""
    response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "wrongpassword"}
    )
    assert response.status_code == 401
    assert "Invalid credentials" in response.json()["detail"]

def test_get_current_user(client: TestClient, auth_headers):
    """Test getting current user info"""
    response = client.get("/api/auth/me", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "test@example.com"

def test_get_current_user_unauthorized(client: TestClient):
    """Test getting current user without token"""
    response = client.get("/api/auth/me")
    assert response.status_code == 401

def test_refresh_token(client: TestClient, test_user):
    """Test token refresh"""
    # First login to get refresh token
    login_response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "testpassword"}
    )
    refresh_token = login_response.json()["refresh_token"]
    
    # Use refresh token to get new access token
    response = client.post(
        "/api/auth/refresh",
        json={"refresh_token": refresh_token}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"

def test_logout(client: TestClient, test_user):
    """Test logout"""
    # First login
    login_response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "testpassword"}
    )
    refresh_token = login_response.json()["refresh_token"]
    
    # Logout
    response = client.post(
        "/api/auth/logout",
        json={"refresh_token": refresh_token}
    )
    assert response.status_code == 200
    assert response.json()["message"] == "Successfully logged out"
    
    # Try to use the refresh token again
    response = client.post(
        "/api/auth/refresh",
        json={"refresh_token": refresh_token}
    )
    assert response.status_code == 401

def test_google_login(client: TestClient, db_session):
    """Test Google OAuth login"""
    response = client.post(
        "/api/auth/google",
        json={
            "token": "fake_google_token",
            "email": "googleuser@example.com",
            "full_name": "Google User"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["token_type"] == "bearer"
    assert "access_token" in data
    assert data["user"]["email"] == "googleuser@example.com"
    
    # Check user was created in database
    user = db_session.query(User).filter(User.email == "googleuser@example.com").first()
    assert user is not None
    assert user.full_name == "Google User"
    assert user.password_hash is None  # OAuth users have no password

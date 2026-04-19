"""
Pytest configuration and fixtures for ScrumFlow backend tests
"""
import pytest
import asyncio
from typing import Generator, AsyncGenerator
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import get_db, Base
from app.config import settings

# Test database URL (in-memory SQLite)
TEST_DATABASE_URL = "sqlite:///:memory:"

# Create test engine
test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

@pytest.fixture(scope="session")
def event_loop() -> Generator[asyncio.AbstractEventLoop, None, None]:
    """Create an instance of the default event loop for the test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()

@pytest.fixture(scope="function")
def db_session() -> Generator[Session, None, None]:
    """Create a fresh database session for each test."""
    Base.metadata.create_all(bind=test_engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=test_engine)

@pytest.fixture(scope="function")
def client(db_session: Session) -> Generator[TestClient, None, None]:
    """Create a test client with the test database."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
    
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()

@pytest.fixture
def test_user(db_session: Session):
    """Create a test user."""
    from app.models import User
    from app.utils import hash_password
    
    user = User(
        full_name="Test User",
        email="test@example.com",
        password_hash=hash_password("testpassword"),
        role="developer"
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user

@pytest.fixture
def test_project(db_session: Session, test_user):
    """Create a test project."""
    from app.models import Project
    
    project = Project(
        name="Test Project",
        description="A test project",
        created_by=test_user.id
    )
    db_session.add(project)
    db_session.commit()
    db_session.refresh(project)
    
    # Add user as member
    project.members.append(test_user)
    db_session.commit()
    return project

@pytest.fixture
def test_task(db_session: Session, test_project, test_user):
    """Create a test task."""
    from app.models import Task
    
    task = Task(
        project_id=test_project.id,
        title="Test Task",
        description="A test task",
        status="todo",
        priority="medium",
        assignee_id=test_user.id
    )
    db_session.add(task)
    db_session.commit()
    db_session.refresh(task)
    return task

@pytest.fixture
def auth_headers(client: TestClient, test_user):
    """Get authentication headers for test user."""
    response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "testpassword"}
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def admin_user(db_session: Session):
    """Create an admin user."""
    from app.models import User
    from app.utils import hash_password
    
    user = User(
        full_name="Admin User",
        email="admin@example.com",
        password_hash=hash_password("adminpassword"),
        role="admin"
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user

@pytest.fixture
def admin_headers(client: TestClient, admin_user):
    """Get authentication headers for admin user."""
    response = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "adminpassword"}
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

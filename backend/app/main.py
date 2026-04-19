"""
ScrumFlow Backend - FastAPI + MySQL
Main application entry point
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from contextlib import asynccontextmanager
from app.utils.error_handler import (
    ScrumFlowException,
    scrmflow_exception_handler,
    http_exception_handler,
    general_exception_handler
)

from app.database import engine, Base
from app.routes import auth, projects, sprints, tasks, discussions, marketplace, users, notifications, files, time_tracking, github, github_sync, github_api, github_test, workspace, ai_insights
from app.config import settings

# Create database tables
Base.metadata.create_all(bind=engine)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("🚀 ScrumFlow Backend Starting...")
    yield
    # Shutdown
    print("🛑 ScrumFlow Backend Shutting Down...")

app = FastAPI(
    title="ScrumFlow API",
    description="Agile Project Management Backend",
    version="1.0.0",
    lifespan=lifespan
)

# Add exception handlers
@app.exception_handler(ScrumFlowException)
async def scrmflow_exception_handler(request: Request, exc: ScrumFlowException):
    return await scrmflow_exception_handler(request, exc)

@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    return await http_exception_handler(request, exc)

@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    return await general_exception_handler(request, exc)

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"detail": exc.errors(), "body": exc.body},
    )

# CORS Configuration
origins = [
    "http://localhost:5173",
    "http://localhost:8080",
    "http://localhost:8081",
    "http://127.0.0.1:5173",
]

# Add production origins from environment
if settings.production:
    origins.extend([
        "https://scrumflow.com",
        "https://www.scrumflow.com",
        "https://app.scrumflow.com",
    ])

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Include routes
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(projects.router, prefix="/api/projects", tags=["Projects"])
app.include_router(sprints.router, prefix="/api/sprints", tags=["Sprints"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])
app.include_router(discussions.router, prefix="/api/discussions", tags=["Discussions"])
app.include_router(marketplace.router, prefix="/api/marketplace", tags=["Marketplace"])
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(notifications.router, prefix="/api/notifications", tags=["Notifications"])
app.include_router(files.router, prefix="/api/files", tags=["Files"])
app.include_router(time_tracking.router, prefix="/api/time-tracking", tags=["Time Tracking"])
app.include_router(github.router, prefix="/api/github", tags=["GitHub Integration"])
app.include_router(github_sync.router, prefix="/api/github-sync", tags=["GitHub Sync"])
app.include_router(github_api.router, prefix="/api/github-api", tags=["GitHub API"])
app.include_router(github_test.router, prefix="/api/github-test", tags=["GitHub Test"])
app.include_router(workspace.router, prefix="/api/workspace", tags=["Workspace"])
app.include_router(ai_insights.router, prefix="/api/ai-insights", tags=["AI Insights"])

from fastapi import WebSocket, WebSocketDisconnect, Query
from app.websockets import manager
from app.routes.auth import get_current_user
from app.database import get_db
from sqlalchemy.orm import Session
from app.models import User, Project
import json
from datetime import datetime

@app.websocket("/ws/projects/{project_id}")
async def websocket_endpoint(
    websocket: WebSocket, 
    project_id: int,
    token: str = Query(..., description="JWT access token"),
    db: Session = Depends(get_db)
):
    """WebSocket endpoint for real-time project updates"""
    # Verify token and get user
    try:
        from app.utils import verify_token
        payload = verify_token(token)
        if not payload:
            await websocket.close(code=4001, reason="Invalid token")
            return
        
        user_id = payload.get("user_id")
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            await websocket.close(code=4001, reason="User not found")
            return
        
        # Verify user has access to project
        project = db.query(Project).filter(Project.id == project_id).first()
        if not project:
            await websocket.close(code=4004, reason="Project not found")
            return
        
        is_member = any(member.id == user.id for member in project.members)
        if not is_member and project.created_by != user.id:
            await websocket.close(code=4003, reason="Access denied")
            return
        
    except Exception as e:
        await websocket.close(code=4000, reason="Authentication failed")
        return
    
    # Connect user to WebSocket
    await manager.connect(websocket, project_id, user_id)
    
    try:
        while True:
            data = await websocket.receive_text()
            # Handle incoming WebSocket messages if needed
            try:
                message = json.loads(data)
                # Process different message types
                if message.get("type") == "ping":
                    await websocket.send_json({"type": "pong", "timestamp": datetime.utcnow().isoformat()})
                # Add more message handling as needed
            except json.JSONDecodeError:
                pass  # Ignore invalid JSON
    except WebSocketDisconnect:
        manager.disconnect(websocket, project_id, user_id)
    except Exception:
        manager.disconnect(websocket, project_id, user_id)

@app.get("/")
async def root():
    return {
        "message": "ScrumFlow API",
        "version": "1.0.0",
        "docs": "/docs"
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )

"""
Pydantic schemas for request/response validation
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime

# ==================== User Schemas ====================

class SkillBase(BaseModel):
    name: str
    proficiency: str = "beginner"

class SkillResponse(SkillBase):
    id: int
    profile_id: int
    
    class Config:
        from_attributes = True

class ProfileBase(BaseModel):
    bio: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    profile_picture: Optional[str] = None
    phone: Optional[str] = None
    country_code: Optional[str] = None
    address: Optional[str] = None
    availability: str = "open"
    years_of_experience: int = 0
    hourly_rate: Optional[float] = None
    is_public: bool = False

class ProfileCreate(ProfileBase):
    pass

class ProfileResponse(ProfileBase):
    id: int
    user_id: int
    skills: List[SkillResponse] = []
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class UserBase(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=255)
    email: EmailStr
    role: str = "developer"

class UserCreate(UserBase):
    password: Optional[str] = Field(None, min_length=8)

class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: datetime
    updated_at: datetime
    profile: Optional[ProfileResponse] = None
    
    class Config:
        from_attributes = True

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None

# ==================== Authentication Schemas ====================

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str
    user: UserResponse

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class TokenData(BaseModel):
    email: Optional[str] = None
    user_id: Optional[int] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class GoogleLoginRequest(BaseModel):
    token: str  # Google JWT token
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None

# ==================== Project Schemas ====================

class ProjectBase(BaseModel):
    name: str = Field(..., min_length=3, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)

class ProjectCreate(ProjectBase):
    pass

class ProjectResponse(ProjectBase):
    id: int
    created_by: int
    created_at: datetime
    updated_at: datetime
    members: List[UserResponse] = []
    
    class Config:
        from_attributes = True

class ProjectDetail(ProjectResponse):
    sprints: List['SprintResponse'] = []
    tasks: List['TaskResponse'] = []

# ==================== Sprint Schemas ====================

class SprintBase(BaseModel):
    name: str
    goal: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: str = "planning"

class SprintCreate(SprintBase):
    project_id: int

class SprintResponse(SprintBase):
    id: int
    project_id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class SprintDetail(SprintResponse):
    tasks: List['TaskResponse'] = []

# ==================== Task Schemas ====================

class TaskBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: str = "todo"
    priority: str = "medium"
    sprint_id: Optional[int] = None
    assignee_id: Optional[int] = None

class TaskCreate(TaskBase):
    project_id: int

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    sprint_id: Optional[int] = None
    assignee_id: Optional[int] = None

class TaskResponse(TaskBase):
    id: int
    project_id: int
    created_at: datetime
    updated_at: datetime
    assignee: Optional[UserResponse] = None
    
    class Config:
        from_attributes = True

# ==================== Discussion Schemas ====================

class DiscussionBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    content: str = Field(..., min_length=1)

class DiscussionCreate(DiscussionBase):
    project_id: int

class DiscussionResponse(DiscussionBase):
    id: int
    project_id: int
    author_id: int
    created_at: datetime
    updated_at: datetime
    author: UserResponse
    
    class Config:
        from_attributes = True

# ==================== Marketplace Schemas ====================

class ServiceRequestBase(BaseModel):
    title: str
    description: str
    budget: Optional[float] = None

class ServiceRequestCreate(ServiceRequestBase):
    pass

class ServiceRequestResponse(ServiceRequestBase):
    id: int
    created_by: int
    status: str
    created_at: datetime
    updated_at: datetime
    creator: UserResponse
    
    class Config:
        from_attributes = True

class ServiceRequestDetail(ServiceRequestResponse):
    applications: List['ServiceApplicationResponse'] = []

class ServiceApplicationBase(BaseModel):
    proposal: str

class ServiceApplicationCreate(ServiceApplicationBase):
    pass

class ServiceApplicationResponse(ServiceApplicationBase):
    id: int
    service_request_id: int
    freelancer_id: int
    status: str
    created_at: datetime
    updated_at: datetime
    freelancer: UserResponse
    
    class Config:
        from_attributes = True

# ==================== Notification Schemas ====================

class NotificationBase(BaseModel):
    message: str
    type: str = "info"

class NotificationCreate(NotificationBase):
    user_id: int
    project_id: Optional[int] = None

class NotificationResponse(NotificationBase):
    id: int
    user_id: int
    is_read: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

# ==================== File Attachment Schemas ====================

class FileAttachmentBase(BaseModel):
    file_name: str

class FileAttachmentResponse(FileAttachmentBase):
    id: int
    project_id: Optional[int]
    task_id: Optional[int]
    file_path: str
    uploaded_by: int
    uploaded_at: datetime
    download_url: Optional[str] = None
    
    class Config:
        from_attributes = True

# ==================== Time Tracking Schemas ====================

class TimeLogBase(BaseModel):
    start_time: datetime
    end_time: Optional[datetime] = None
    duration_seconds: int = 0

class TimeLogCreate(TimeLogBase):
    task_id: int

class TimeLogUpdate(BaseModel):
    end_time: Optional[datetime] = None
    duration_seconds: Optional[int] = None

class TimeLogResponse(TimeLogBase):
    id: int
    task_id: int
    user_id: int
    
    class Config:
        from_attributes = True

class TimerResponse(BaseModel):
    time_log_id: int
    task_id: int
    start_time: datetime
    is_active: bool
    duration_seconds: Optional[int] = None

# ==================== Filter Schemas ====================

class TaskFilter(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    assignee_id: Optional[int] = None
    sprint_id: Optional[int] = None

class ProjectFilter(BaseModel):
    created_by: Optional[int] = None
    member_id: Optional[int] = None

# ==================== GitHub Integration Schemas ====================

class ConnectedRepositoryBase(BaseModel):
    repository_url: str
    access_token: str
    webhook_secret: str

class ConnectedRepositoryCreate(ConnectedRepositoryBase):
    project_id: int

class ConnectedRepositoryResponse(ConnectedRepositoryBase):
    id: int
    project_id: int
    repository_name: str
    owner: str
    branch: str
    is_active: bool
    last_sync: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class CommitBase(BaseModel):
    commit_hash: str
    author_name: str
    author_email: str
    message: str
    commit_date: datetime
    additions: int
    deletions: int
    changed_files: int
    branch: str

class CommitResponse(CommitBase):
    id: int
    repository_id: int
    
    class Config:
        from_attributes = True

class FileChangeBase(BaseModel):
    file_path: str
    file_name: str
    change_type: str
    additions: int
    deletions: int
    programming_language: Optional[str]

class FileChangeResponse(FileChangeBase):
    id: int
    repository_id: int
    commit_id: int
    
    class Config:
        from_attributes = True

class ArchitectureSnapshotResponse(BaseModel):
    id: int
    project_id: int
    repository_id: int
    commit_hash: str
    snapshot_data: dict
    tech_stack: List[str]
    created_at: datetime
    
    class Config:
        from_attributes = True

class ProjectMetricResponse(BaseModel):
    id: int
    project_id: int
    repository_id: int
    metric_type: str
    metric_value: float
    metric_data: Optional[dict]
    recorded_at: datetime
    
    class Config:
        from_attributes = True

class WorkspaceDataResponse(BaseModel):
    project: dict
    repository: ConnectedRepositoryResponse
    commits: List[CommitResponse]
    architecture: Optional[ArchitectureSnapshotResponse]
    metrics: List[ProjectMetricResponse]
    recent_changes: List[FileChangeResponse]
    user_role: str

# Update forward references
ProjectDetail.model_rebuild()
SprintDetail.model_rebuild()
ServiceRequestDetail.model_rebuild()

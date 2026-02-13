"""
Pydantic schemas for request/response validation
"""
from pydantic import BaseModel, EmailStr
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
    full_name: str
    email: EmailStr
    role: str = "developer"

class UserCreate(UserBase):
    password: Optional[str] = None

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
    token_type: str
    user: UserResponse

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
    name: str
    description: Optional[str] = None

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
    title: str
    description: Optional[str] = None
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
    title: str
    content: str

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

# Update forward references
ProjectDetail.model_rebuild()
SprintDetail.model_rebuild()
ServiceRequestDetail.model_rebuild()

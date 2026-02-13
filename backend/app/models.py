"""
SQLAlchemy database models
"""
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Enum, Float, Table
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from datetime import datetime
from app.database import Base

# Association table for Project Members (many-to-many)
project_members = Table(
    'project_members',
    Base.metadata,
    Column('project_id', Integer, ForeignKey('project.id', ondelete='CASCADE')),
    Column('user_id', Integer, ForeignKey('user.id', ondelete='CASCADE'))
)

class User(Base):
    __tablename__ = "user"
    
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=True)  # Nullable for Google OAuth
    role = Column(String(50), default="developer")  # developer, product_owner, scrum_master, freelancer, admin
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    # Relationships
    profile = relationship("Profile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    projects = relationship("Project", secondary=project_members, back_populates="members")
    created_projects = relationship("Project", back_populates="creator", foreign_keys="Project.created_by")
    tasks = relationship("Task", back_populates="assignee")
    discussions = relationship("Discussion", back_populates="author")
    service_requests = relationship("ServiceRequest", back_populates="creator")
    service_applications = relationship("ServiceApplication", back_populates="freelancer")

class Profile(Base):
    __tablename__ = "profile"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('user.id', ondelete='CASCADE'), unique=True, nullable=False)
    bio = Column(Text, nullable=True)
    github_url = Column(String(255), nullable=True)
    portfolio_url = Column(String(255), nullable=True)
    profile_picture = Column(String(255), nullable=True)
    phone = Column(String(20), nullable=True)
    country_code = Column(String(10), nullable=True)
    address = Column(Text, nullable=True)
    availability = Column(String(50), default="open")  # open, not_available
    years_of_experience = Column(Integer, default=0)
    hourly_rate = Column(Float, nullable=True)
    is_public = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="profile")
    skills = relationship("Skill", back_populates="profile", cascade="all, delete-orphan")

class Skill(Base):
    __tablename__ = "skill"
    
    id = Column(Integer, primary_key=True, index=True)
    profile_id = Column(Integer, ForeignKey('profile.id', ondelete='CASCADE'), nullable=False)
    name = Column(String(255), nullable=False)
    proficiency = Column(String(50), default="beginner")  # beginner, intermediate, advanced, expert
    created_at = Column(DateTime, server_default=func.now())
    
    # Relationships
    profile = relationship("Profile", back_populates="skills")

class Project(Base):
    __tablename__ = "project"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    created_by = Column(Integer, ForeignKey('user.id'), nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    # Relationships
    creator = relationship("User", back_populates="created_projects", foreign_keys=[created_by])
    members = relationship("User", secondary=project_members, back_populates="projects")
    sprints = relationship("Sprint", back_populates="project", cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="project", cascade="all, delete-orphan")
    discussions = relationship("Discussion", back_populates="project", cascade="all, delete-orphan")

class Sprint(Base):
    __tablename__ = "sprint"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey('project.id', ondelete='CASCADE'), nullable=False)
    name = Column(String(255), nullable=False)
    goal = Column(Text, nullable=True)
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    status = Column(String(50), default="planning")  # planning, active, completed, cancelled
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    # Relationships
    project = relationship("Project", back_populates="sprints")
    tasks = relationship("Task", back_populates="sprint", cascade="all, delete-orphan")

class Task(Base):
    __tablename__ = "task"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey('project.id', ondelete='CASCADE'), nullable=False)
    sprint_id = Column(Integer, ForeignKey('sprint.id', ondelete='CASCADE'), nullable=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String(50), default="todo")  # todo, in_progress, done, blocked
    priority = Column(String(50), default="medium")  # low, medium, high, critical
    assignee_id = Column(Integer, ForeignKey('user.id'), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    # Relationships
    project = relationship("Project", back_populates="tasks")
    sprint = relationship("Sprint", back_populates="tasks")
    assignee = relationship("User", back_populates="tasks")

class Discussion(Base):
    __tablename__ = "discussion"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey('project.id', ondelete='CASCADE'), nullable=False)
    author_id = Column(Integer, ForeignKey('user.id'), nullable=False)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    # Relationships
    project = relationship("Project", back_populates="discussions")
    author = relationship("User", back_populates="discussions")

class ServiceRequest(Base):
    __tablename__ = "service_request"
    
    id = Column(Integer, primary_key=True, index=True)
    created_by = Column(Integer, ForeignKey('user.id'), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    budget = Column(Float, nullable=True)
    status = Column(String(50), default="open")  # open, in_progress, completed, cancelled
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    # Relationships
    creator = relationship("User", back_populates="service_requests")
    applications = relationship("ServiceApplication", back_populates="service_request", cascade="all, delete-orphan")

class ServiceApplication(Base):
    __tablename__ = "service_application"
    
    id = Column(Integer, primary_key=True, index=True)
    service_request_id = Column(Integer, ForeignKey('service_request.id', ondelete='CASCADE'), nullable=False)
    freelancer_id = Column(Integer, ForeignKey('user.id'), nullable=False)
    proposal = Column(Text, nullable=False)
    status = Column(String(50), default="pending")  # pending, accepted, rejected
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    # Relationships
    service_request = relationship("ServiceRequest", back_populates="applications")
    freelancer = relationship("User", back_populates="service_applications")

"""
GitHub Sync database models
"""
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from datetime import datetime
from app.database import Base

class GitHubRepository(Base):
    __tablename__ = "github_repository"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey('project.id', ondelete='CASCADE'), nullable=False)
    repository_url = Column(String(500), nullable=False)
    repository_name = Column(String(255), nullable=False)
    owner = Column(String(255), nullable=False)
    branch = Column(String(100), default="main")
    access_token = Column(String(500), nullable=True)  # Encrypted
    webhook_secret = Column(String(255), nullable=True)  # Encrypted
    is_active = Column(Boolean, default=True)
    last_sync = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    # Relationships
    project = relationship("Project", back_populates="github_repository")
    commits = relationship("CommitLog", back_populates="repository", cascade="all, delete-orphan")
    file_changes = relationship("FileChange", back_populates="repository", cascade="all, delete-orphan")
    sync_history = relationship("SyncHistory", back_populates="repository", cascade="all, delete-orphan")

class CommitLog(Base):
    __tablename__ = "commit_log"
    
    id = Column(Integer, primary_key=True, index=True)
    repository_id = Column(Integer, ForeignKey('github_repository.id', ondelete='CASCADE'), nullable=False)
    commit_hash = Column(String(40), nullable=False, index=True)
    author_name = Column(String(255), nullable=False)
    author_email = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    commit_timestamp = Column(DateTime, nullable=False)
    additions = Column(Integer, default=0)
    deletions = Column(Integer, default=0)
    changed_files = Column(Integer, default=0)
    branch = Column(String(100), nullable=False)
    
    # Relationships
    repository = relationship("GitHubRepository", back_populates="commits")
    file_changes = relationship("FileChange", back_populates="commit", cascade="all, delete-orphan")

class FileChange(Base):
    __tablename__ = "file_change"
    
    id = Column(Integer, primary_key=True, index=True)
    repository_id = Column(Integer, ForeignKey('github_repository.id', ondelete='CASCADE'), nullable=False)
    commit_id = Column(Integer, ForeignKey('commit_log.id', ondelete='CASCADE'), nullable=False)
    file_path = Column(String(1000), nullable=False)
    file_name = Column(String(255), nullable=False)
    change_type = Column(String(20), nullable=False)  # added, modified, deleted, renamed
    additions = Column(Integer, default=0)
    deletions = Column(Integer, default=0)
    file_size = Column(Integer, default=0)
    
    # Relationships
    repository = relationship("GitHubRepository", back_populates="file_changes")
    commit = relationship("CommitLog", back_populates="file_changes")

class SyncHistory(Base):
    __tablename__ = "sync_history"
    
    id = Column(Integer, primary_key=True, index=True)
    repository_id = Column(Integer, ForeignKey('github_repository.id', ondelete='CASCADE'), nullable=False)
    sync_type = Column(String(50), nullable=False)  # webhook, manual, scheduled
    status = Column(String(20), nullable=False)  # success, failed, partial
    commits_processed = Column(Integer, default=0)
    files_processed = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    sync_data = Column(JSON, nullable=True)  # Additional sync metadata
    started_at = Column(DateTime, server_default=func.now())
    completed_at = Column(DateTime, nullable=True)
    
    # Relationships
    repository = relationship("GitHubRepository", back_populates="sync_history")

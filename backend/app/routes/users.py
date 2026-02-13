"""
User and profile management routes
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import User, Profile
from app.schemas import UserResponse, ProfileResponse, ProfileCreate, UserUpdate
from app.routes.auth import get_current_user

router = APIRouter()

@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user: User = Depends(get_current_user)
):
    """Get current user profile"""
    return UserResponse.from_orm(current_user)

@router.put("/me", response_model=UserResponse)
async def update_current_user(
    user_data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update current user"""
    if user_data.full_name:
        current_user.full_name = user_data.full_name
    if user_data.role:
        current_user.role = user_data.role
    
    db.commit()
    db.refresh(current_user)
    return UserResponse.from_orm(current_user)

@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: int,
    db: Session = Depends(get_db)
):
    """Get public user profile"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserResponse.from_orm(user)

# ==================== Profile Management ====================

@router.get("/me/profile", response_model=ProfileResponse)
async def get_my_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current user's profile"""
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        # Create default profile if doesn't exist
        profile = Profile(user_id=current_user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    
    return ProfileResponse.from_orm(profile)

@router.put("/me/profile", response_model=ProfileResponse)
async def update_my_profile(
    profile_data: ProfileCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update current user's profile"""
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    
    if not profile:
        profile = Profile(user_id=current_user.id)
    
    # Update fields
    if profile_data.bio is not None:
        profile.bio = profile_data.bio
    if profile_data.github_url is not None:
        profile.github_url = profile_data.github_url
    if profile_data.portfolio_url is not None:
        profile.portfolio_url = profile_data.portfolio_url
    if profile_data.profile_picture is not None:
        profile.profile_picture = profile_data.profile_picture
    if profile_data.phone is not None:
        profile.phone = profile_data.phone
    if profile_data.country_code is not None:
        profile.country_code = profile_data.country_code
    if profile_data.address is not None:
        profile.address = profile_data.address
    if profile_data.availability is not None:
        profile.availability = profile_data.availability
    if profile_data.years_of_experience is not None:
        profile.years_of_experience = profile_data.years_of_experience
    if profile_data.hourly_rate is not None:
        profile.hourly_rate = profile_data.hourly_rate
    if profile_data.is_public is not None:
        profile.is_public = profile_data.is_public
    
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return ProfileResponse.from_orm(profile)

@router.get("/{user_id}/profile", response_model=ProfileResponse)
async def get_user_profile(
    user_id: int,
    db: Session = Depends(get_db)
):
    """Get user's public profile"""
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    return ProfileResponse.from_orm(profile)

# ==================== Skills ====================

@router.post("/me/skills")
async def add_skill(
    skill_data: dict,  # {name: str, proficiency: str}
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Add a skill to current user's profile"""
    from app.models import Skill
    
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        profile = Profile(user_id=current_user.id)
        db.add(profile)
        db.flush()
    
    skill = Skill(
        profile_id=profile.id,
        name=skill_data.get("name"),
        proficiency=skill_data.get("proficiency", "beginner")
    )
    db.add(skill)
    db.commit()
    
    return {"message": "Skill added"}

@router.delete("/me/skills/{skill_id}")
async def delete_skill(
    skill_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a skill from current user's profile"""
    from app.models import Skill
    
    skill = db.query(Skill).filter(Skill.id == skill_id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    
    # Check ownership
    if skill.profile.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db.delete(skill)
    db.commit()
    return {"message": "Skill deleted"}

# ==================== User Search ====================

@router.get("/search/freelancers", response_model=List[UserResponse])
async def search_freelancers(
    role: str = "freelancer",
    db: Session = Depends(get_db)
):
    """Search for freelancers"""
    users = db.query(User).filter(
        User.role == role,
        User.is_active == True
    ).all()
    
    return [UserResponse.from_orm(u) for u in users]

@router.get("/", response_model=List[UserResponse])
async def list_users(
    role: str = None,
    db: Session = Depends(get_db)
):
    """List all users (optionally filtered by role)"""
    query = db.query(User).filter(User.is_active == True)
    
    if role:
        query = query.filter(User.role == role)
    
    users = query.all()
    return [UserResponse.from_orm(u) for u in users]

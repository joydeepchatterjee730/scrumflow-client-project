"""
Marketplace routes - Service requests and freelancer applications
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import User, ServiceRequest, ServiceApplication
from app.schemas import (
    ServiceRequestCreate, ServiceRequestResponse, ServiceRequestDetail,
    ServiceApplicationCreate, ServiceApplicationResponse
)
from app.routes.auth import get_current_user

router = APIRouter()

# ==================== Service Requests ====================

@router.post("/requests", response_model=ServiceRequestResponse)
async def create_service_request(
    request_data: ServiceRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new service request"""
    db_request = ServiceRequest(
        created_by=current_user.id,
        title=request_data.title,
        description=request_data.description,
        budget=request_data.budget,
        status="open"
    )
    db.add(db_request)
    db.commit()
    db.refresh(db_request)
    return ServiceRequestResponse.from_orm(db_request)

@router.get("/requests", response_model=List[ServiceRequestResponse])
async def list_service_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all open service requests"""
    requests = db.query(ServiceRequest).filter(
        ServiceRequest.status == "open"
    ).order_by(ServiceRequest.created_at.desc()).all()
    
    return [ServiceRequestResponse.from_orm(r) for r in requests]

@router.get("/requests/{request_id}", response_model=ServiceRequestDetail)
async def get_service_request(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get service request details"""
    service_request = db.query(ServiceRequest).filter(
        ServiceRequest.id == request_id
    ).first()
    
    if not service_request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    return ServiceRequestDetail.from_orm(service_request)

@router.put("/requests/{request_id}", response_model=ServiceRequestResponse)
async def update_service_request(
    request_id: int,
    request_data: ServiceRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update service request"""
    service_request = db.query(ServiceRequest).filter(
        ServiceRequest.id == request_id
    ).first()
    
    if not service_request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Only creator can update
    if service_request.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    service_request.title = request_data.title
    service_request.description = request_data.description
    service_request.budget = request_data.budget
    
    db.commit()
    db.refresh(service_request)
    return ServiceRequestResponse.from_orm(service_request)

@router.delete("/requests/{request_id}")
async def delete_service_request(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete service request"""
    service_request = db.query(ServiceRequest).filter(
        ServiceRequest.id == request_id
    ).first()
    
    if not service_request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if service_request.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db.delete(service_request)
    db.commit()
    return {"message": "Request deleted"}

@router.post("/requests/{request_id}/close")
async def close_service_request(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Close a service request"""
    service_request = db.query(ServiceRequest).filter(
        ServiceRequest.id == request_id
    ).first()
    
    if not service_request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if service_request.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    service_request.status = "completed"
    db.commit()
    return {"message": "Request closed"}

# ==================== Service Applications ====================

@router.post("/applications", response_model=ServiceApplicationResponse)
async def create_application(
    app_data: ServiceApplicationCreate,
    service_request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Apply for a service request"""
    # Check if request exists
    service_request = db.query(ServiceRequest).filter(
        ServiceRequest.id == service_request_id
    ).first()
    
    if not service_request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if service_request.status != "open":
        raise HTTPException(status_code=400, detail="Request is not open")
    
    # Check if already applied
    existing = db.query(ServiceApplication).filter(
        ServiceApplication.service_request_id == service_request_id,
        ServiceApplication.freelancer_id == current_user.id
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="Already applied to this request")
    
    db_application = ServiceApplication(
        service_request_id=service_request_id,
        freelancer_id=current_user.id,
        proposal=app_data.proposal,
        status="pending"
    )
    db.add(db_application)
    db.commit()
    db.refresh(db_application)
    return ServiceApplicationResponse.from_orm(db_application)

@router.get("/applications/{request_id}", response_model=List[ServiceApplicationResponse])
async def list_applications(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List applications for a request (only creator can see)"""
    service_request = db.query(ServiceRequest).filter(
        ServiceRequest.id == request_id
    ).first()
    
    if not service_request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if service_request.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    applications = db.query(ServiceApplication).filter(
        ServiceApplication.service_request_id == request_id
    ).order_by(ServiceApplication.created_at.desc()).all()
    
    return [ServiceApplicationResponse.from_orm(a) for a in applications]

@router.post("/applications/{application_id}/accept")
async def accept_application(
    application_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Accept a freelancer application"""
    application = db.query(ServiceApplication).filter(
        ServiceApplication.id == application_id
    ).first()
    
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Check authorization
    if application.service_request.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    application.status = "accepted"
    db.commit()
    return {"message": "Application accepted"}

@router.post("/applications/{application_id}/reject")
async def reject_application(
    application_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Reject a freelancer application"""
    application = db.query(ServiceApplication).filter(
        ServiceApplication.id == application_id
    ).first()
    
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Check authorization
    if application.service_request.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    application.status = "rejected"
    db.commit()
    return {"message": "Application rejected"}

@router.get("/freelancers", response_model=List[ServiceRequestResponse])
async def list_freelancers(
    db: Session = Depends(get_db)
):
    """List all freelancers (public list for finding talent)"""
    from app.models import Profile
    freelancers = db.query(User).filter(
        User.role == "freelancer",
        User.is_active == True
    ).all()
    
    return [{"id": f.id, "full_name": f.full_name, "email": f.email} for f in freelancers]

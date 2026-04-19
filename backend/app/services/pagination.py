"""
Pagination utilities for API endpoints
"""
from typing import Generic, TypeVar, List, Optional, Dict, Any
from pydantic import BaseModel, Field
from sqlalchemy.orm import Query
from sqlalchemy import asc, desc

T = TypeVar('T')

class PaginationParams(BaseModel):
    """Pagination parameters"""
    page: int = Field(default=1, ge=1, description="Page number")
    size: int = Field(default=20, ge=1, le=100, description="Items per page")
    sort_by: Optional[str] = Field(default=None, description="Field to sort by")
    sort_order: str = Field(default="asc", regex="^(asc|desc)$", description="Sort order")

class PaginatedResponse(BaseModel, Generic[T]):
    """Paginated response wrapper"""
    items: List[T] = Field(description="List of items")
    total: int = Field(description="Total number of items")
    page: int = Field(description="Current page number")
    size: int = Field(description="Items per page")
    pages: int = Field(description="Total number of pages")
    has_next: bool = Field(description="Whether there's a next page")
    has_prev: bool = Field(description="Whether there's a previous page")

def paginate_query(query: Query, params: PaginationParams) -> tuple[Query, Dict[str, Any]]:
    """Apply pagination to a SQLAlchemy query"""
    # Count total items
    total = query.count()
    
    # Calculate pagination info
    pages = (total + params.size - 1) // params.size
    has_next = params.page < pages
    has_prev = params.page > 1
    
    # Apply sorting
    if params.sort_by:
        sort_column = getattr(query.column_descriptions[0]['type'], params.sort_by, None)
        if sort_column is not None:
            if params.sort_order == "desc":
                query = query.order_by(desc(sort_column))
            else:
                query = query.order_by(asc(sort_column))
    
    # Apply pagination
    offset = (params.page - 1) * params.size
    query = query.offset(offset).limit(params.size)
    
    pagination_info = {
        "total": total,
        "page": params.page,
        "size": params.size,
        "pages": pages,
        "has_next": has_next,
        "has_prev": has_prev
    }
    
    return query, pagination_info

def create_paginated_response(items: List[T], pagination_info: Dict[str, Any]) -> PaginatedResponse[T]:
    """Create a paginated response"""
    return PaginatedResponse[T](
        items=items,
        **pagination_info
    )

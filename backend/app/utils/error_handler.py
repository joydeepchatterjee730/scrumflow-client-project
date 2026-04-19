"""
Centralized Error Handling and Logging
"""
import logging
import traceback
from typing import Dict, Any, Optional
from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from datetime import datetime

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('scrumflow.log'),
        logging.StreamHandler()
    ]
)

logger = logging.getLogger(__name__)

class ScrumFlowException(Exception):
    """Custom exception for ScrumFlow application"""
    def __init__(
        self,
        message: str,
        status_code: int = 500,
        error_code: str = "INTERNAL_ERROR",
        details: Optional[Dict[str, Any]] = None
    ):
        self.message = message
        self.status_code = status_code
        self.error_code = error_code
        self.details = details or {}
        super().__init__(self.message)

class ValidationError(ScrumFlowException):
    """Validation error"""
    def __init__(self, message: str, details: Optional[Dict[str, Any]] = None):
        super().__init__(
            message=message,
            status_code=400,
            error_code="VALIDATION_ERROR",
            details=details
        )

class AuthenticationError(ScrumFlowException):
    """Authentication error"""
    def __init__(self, message: str = "Authentication failed"):
        super().__init__(
            message=message,
            status_code=401,
            error_code="AUTHENTICATION_ERROR"
        )

class AuthorizationError(ScrumFlowException):
    """Authorization error"""
    def __init__(self, message: str = "Access denied"):
        super().__init__(
            message=message,
            status_code=403,
            error_code="AUTHORIZATION_ERROR"
        )

class NotFoundError(ScrumFlowException):
    """Resource not found error"""
    def __init__(self, message: str = "Resource not found"):
        super().__init__(
            message=message,
            status_code=404,
            error_code="NOT_FOUND"
        )

class ConflictError(ScrumFlowException):
    """Conflict error"""
    def __init__(self, message: str, details: Optional[Dict[str, Any]] = None):
        super().__init__(
            message=message,
            status_code=409,
            error_code="CONFLICT_ERROR",
            details=details
        )

def log_error(
    error: Exception,
    request: Optional[Request] = None,
    user_id: Optional[int] = None,
    additional_context: Optional[Dict[str, Any]] = None
) -> None:
    """Log error with context"""
    error_data = {
        "timestamp": datetime.utcnow().isoformat(),
        "error_type": type(error).__name__,
        "error_message": str(error),
        "traceback": traceback.format_exc(),
        "user_id": user_id,
        "request_path": request.url.path if request else None,
        "request_method": request.method if request else None,
        "additional_context": additional_context or {}
    }
    
    logger.error(f"ScrumFlow Error: {error_data}")

def create_error_response(
    error: Exception,
    request: Optional[Request] = None,
    user_id: Optional[int] = None
) -> JSONResponse:
    """Create standardized error response"""
    
    # Log the error
    log_error(error, request, user_id)
    
    # Handle different types of exceptions
    if isinstance(error, ScrumFlowException):
        return JSONResponse(
            status_code=error.status_code,
            content={
                "error": {
                    "code": error.error_code,
                    "message": error.message,
                    "details": error.details,
                    "timestamp": datetime.utcnow().isoformat()
                }
            }
        )
    elif isinstance(error, HTTPException):
        return JSONResponse(
            status_code=error.status_code,
            content={
                "error": {
                    "code": "HTTP_ERROR",
                    "message": error.detail,
                    "timestamp": datetime.utcnow().isoformat()
                }
            }
        )
    else:
        # Unexpected error
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": "An unexpected error occurred",
                    "timestamp": datetime.utcnow().isoformat()
                }
            }
        )

async def scrmflow_exception_handler(
    request: Request,
    exc: ScrumFlowException
) -> JSONResponse:
    """Global exception handler for ScrumFlow exceptions"""
    user_id = getattr(request.state, 'user_id', None)
    return create_error_response(exc, request, user_id)

async def http_exception_handler(
    request: Request,
    exc: HTTPException
) -> JSONResponse:
    """Global exception handler for HTTP exceptions"""
    user_id = getattr(request.state, 'user_id', None)
    return create_error_response(exc, request, user_id)

async def general_exception_handler(
    request: Request,
    exc: Exception
) -> JSONResponse:
    """Global exception handler for unexpected exceptions"""
    user_id = getattr(request.state, 'user_id', None)
    return create_error_response(exc, request, user_id)

def sanitize_input(data: Any) -> Any:
    """Sanitize user input to prevent injection attacks"""
    if isinstance(data, str):
        # Remove potentially dangerous characters
        dangerous_chars = ['<', '>', '"', "'", '&', 'script', 'javascript:', 'data:']
        sanitized = data
        for char in dangerous_chars:
            sanitized = sanitized.replace(char, '')
        return sanitized.strip()
    elif isinstance(data, dict):
        return {key: sanitize_input(value) for key, value in data.items()}
    elif isinstance(data, list):
        return [sanitize_input(item) for item in data]
    else:
        return data

def validate_pagination_params(
    page: int = 1,
    limit: int = 50,
    max_limit: int = 100
) -> tuple[int, int]:
    """Validate and normalize pagination parameters"""
    try:
        page = max(1, int(page))
        limit = max(1, min(int(limit), max_limit))
        return page, limit
    except (ValueError, TypeError):
        return 1, 50

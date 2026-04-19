# ScrumFlow - Production-Ready Agile Project Management System

A comprehensive, production-ready agile project management platform built with FastAPI (backend) and React/Vue (frontend) that supports real-time collaboration, time tracking, file management, and advanced notification systems.

## Features

### Core Functionality
- **Project Management**: Create and manage projects with team collaboration
- **Sprint Management**: Plan and execute sprints with goal tracking
- **Task Management**: Comprehensive task tracking with Kanban board support
- **Real-time Updates**: WebSocket-based live collaboration
- **Time Tracking**: Built-in timer system with detailed time logs
- **File Management**: Upload and organize project files
- **Discussion System**: Team communication and knowledge sharing
- **Marketplace**: Freelancer service integration
- **Notifications**: Real-time in-app notifications

### Advanced Features
- **Authentication**: JWT with refresh tokens, Google OAuth support
- **Pagination**: Efficient data loading with filtering and sorting
- **WebSocket System**: Real-time updates for tasks, sprints, and discussions
- **File Upload**: Secure file management with metadata tracking
- **Time Tracking**: Start/stop timers with detailed analytics
- **Notification System**: Trigger-based notifications for all major events
- **API Documentation**: Comprehensive OpenAPI/Swagger documentation

## Technology Stack

### Backend
- **FastAPI**: Modern, fast web framework for building APIs
- **SQLAlchemy**: Powerful ORM for database operations
- **MySQL**: Production-ready relational database
- **JWT**: Secure authentication with refresh tokens
- **WebSocket**: Real-time communication
- **Pydantic**: Data validation and serialization
- **Pytest**: Comprehensive testing framework

### Frontend
- **React/Vue**: Modern frontend framework
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first CSS framework
- **shadcn/ui**: High-quality component library
- **React Query**: Data fetching and state management
- **Vitest**: Fast and reliable testing framework

## Quick Start

### Prerequisites
- Node.js 18+ and npm
- Python 3.8+
- MySQL 8.0+
- Git

### Backend Setup

1. **Clone the repository**
```bash
git clone <repository-url>
cd scrumflow-agile-main
```

2. **Set up Python environment**
```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate
```

3. **Install dependencies**
```bash
pip install -r requirements.txt
```

4. **Configure environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

5. **Set up database**
```bash
# Create MySQL database
mysql -u root -p
CREATE DATABASE scrumflow;

# Run migrations (if using Alembic)
alembic upgrade head
```

6. **Start the backend server**
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Setup

1. **Install dependencies**
```bash
cd frontend
npm install
```

2. **Configure environment variables**
```bash
cp .env.example .env.local
# Edit .env.local with your API URLs
```

3. **Start the development server**
```bash
npm run dev
```

## Environment Variables

### Backend (.env)
```env
# Database
DATABASE_URL=mysql+pymysql://username:password@localhost:3306/scrumflow

# JWT Configuration
SECRET_KEY=your-super-secret-key-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

# Google OAuth (Optional)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# API Configuration
API_V1_STR=/api
PROJECT_NAME=ScrumFlow
```

### Frontend (.env.local)
```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_WS_URL=ws://localhost:8000/ws
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

## API Documentation

Once the backend is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### Key API Endpoints

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user info

#### Projects
- `GET /api/projects/` - List projects (with pagination)
- `POST /api/projects/` - Create project
- `GET /api/projects/{id}` - Get project details
- `PUT /api/projects/{id}` - Update project
- `DELETE /api/projects/{id}` - Delete project

#### Tasks
- `GET /api/tasks/project/{project_id}` - List project tasks
- `POST /api/tasks/` - Create task
- `GET /api/tasks/{id}` - Get task details
- `PUT /api/tasks/{id}` - Update task
- `DELETE /api/tasks/{id}` - Delete task

#### Sprints
- `GET /api/sprints/project/{project_id}` - List project sprints
- `POST /api/sprints/` - Create sprint
- `PUT /api/sprints/{id}` - Update sprint
- `DELETE /api/sprints/{id}` - Delete sprint

#### Notifications
- `GET /api/notifications/` - Get user notifications
- `POST /api/notifications/{id}/read` - Mark as read
- `POST /api/notifications/read-all` - Mark all as read
- `DELETE /api/notifications/{id}` - Delete notification

#### Files
- `POST /api/files/upload` - Upload file
- `GET /api/files/{id}/download` - Download file
- `GET /api/files/project/{project_id}` - Get project files
- `DELETE /api/files/{id}` - Delete file

#### Time Tracking
- `POST /api/time-tracking/tasks/{id}/start` - Start timer
- `POST /api/time-tracking/tasks/{id}/stop` - Stop timer
- `GET /api/time-tracking/tasks/{id}/logs` - Get task time logs
- `GET /api/time-tracking/user/total` - Get user total time

## WebSocket Events

Connect to WebSocket for real-time updates:
```javascript
const ws = new WebSocket(`ws://localhost:8000/ws/projects/${projectId}?token=${accessToken}`);

// Events received:
- task_created
- task_updated
- task_deleted
- sprint_created
- sprint_updated
- sprint_deleted
- discussion_created
- discussion_updated
- notification
- user_connected
- user_disconnected
```

## Testing

### Backend Tests
```bash
cd backend
pytest -v
```

### Frontend Tests
```bash
cd frontend
npm run test
```

### Test Coverage
- Authentication flows
- Task management operations
- Sprint lifecycle
- File upload/download
- Time tracking functionality
- WebSocket communication
- API error handling

## Deployment

### Production Deployment

1. **Backend Deployment**
```bash
# Install production dependencies
pip install -r requirements.txt

# Set production environment variables
export DATABASE_URL=mysql+pymysql://user:pass@host/db
export SECRET_KEY=your-production-secret

# Run with Gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker
```

2. **Frontend Deployment**
```bash
# Build for production
npm run build

# Deploy build files to web server
# The build/ directory contains static files
```

### Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d
```

### Environment Configuration
- Use environment variables for all configuration
- Set secure JWT secrets in production
- Configure proper CORS origins
- Set up SSL/TLS certificates
- Configure database connection pooling

## Security Considerations

- **JWT Tokens**: Use secure secrets and proper expiration
- **Password Hashing**: Bcrypt with proper salt rounds
- **CORS**: Configure appropriate origins
- **File Uploads**: Validate file types and sizes
- **SQL Injection**: SQLAlchemy provides protection
- **XSS Protection**: Input validation and sanitization
- **Rate Limiting**: Implement API rate limiting
- **HTTPS**: Use SSL in production

## Performance Optimization

- **Database Indexing**: Proper indexes on frequently queried columns
- **Pagination**: Efficient data loading for large datasets
- **Caching**: Redis for session storage and caching
- **WebSocket Management**: Efficient connection handling
- **File Storage**: Consider CDN for file uploads
- **Database Pooling**: Connection pooling for performance

## Monitoring and Logging

- **Application Logs**: Structured logging with proper levels
- **Error Tracking**: Integration with error monitoring services
- **Performance Metrics**: API response time monitoring
- **Database Monitoring**: Query performance tracking
- **WebSocket Metrics**: Connection and message statistics

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue in the repository
- Check the API documentation
- Review the test cases for usage examples

## Changelog

### Version 2.0.0 - Production Ready
- Added comprehensive authentication with refresh tokens
- Implemented real-time WebSocket system
- Added file upload and management
- Implemented time tracking with timers
- Created notification system
- Added pagination and filtering
- Enhanced error handling and validation
- Added comprehensive test suite
- Improved API documentation
- Optimized performance and security

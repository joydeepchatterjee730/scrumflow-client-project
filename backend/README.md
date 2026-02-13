# ScrumFlow Backend - FastAPI + MySQL

Production-ready backend for the ScrumFlow Agile Project Management System.

## Features

✅ **Authentication**
- Email/password registration and login
- Google OAuth integration
- JWT token-based auth
- Role-based access control

✅ **Project Management**
- Create and manage projects
- Add/remove team members
- Track project progress

✅ **Sprint Planning**
- Create sprints
- Set sprint goals and timelines
- Track sprint status

✅ **Task Management**
- Create and assign tasks
- Update task status and priority
- Sprint-based task organization

✅ **Team Collaboration**
- Discussions within projects
- Real-time updates
- Team communication

✅ **Marketplace**
- Service requests
- Freelancer applications
- Project proposals

✅ **User Profiles**
- Detailed user profiles
- Skills management
- Availability tracking

## Tech Stack

- **Framework**: FastAPI 0.104+
- **Database**: MySQL 8.0+ / MariaDB 10.5+
- **ORM**: SQLAlchemy 2.0+
- **Auth**: JWT + passlib + python-jose
- **Validation**: Pydantic v2
- **Server**: Uvicorn

## Quick Start

### Prerequisites

- Python 3.10+
- MySQL 8.0+
- pip

### Installation

1. **Clone and setup**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
```

2. **Configure database**
```bash
# Create .env file
cp .env.example .env

# Edit .env with your database credentials
# DATABASE_URL=mysql+pymysql://user:password@localhost:3306/scrumflow
```

3. **Create database**
```bash
mysql -u root -p
CREATE DATABASE scrumflow CHARACTER SET utf8mb4;
CREATE USER 'scrumflow_user'@'localhost' IDENTIFIED BY 'password';
GRANT ALL PRIVILEGES ON scrumflow.* TO 'scrumflow_user'@'localhost';
FLUSH PRIVILEGES;
```

4. **Initialize database tables**
```bash
python -c "from app.database import Base, engine; Base.metadata.create_all(bind=engine)"
```

5. **Run server**
```bash
python app/main.py
# or
uvicorn app.main:app --reload --port 8000
```

Visit `http://localhost:8000/docs` for API documentation.

## Project Structure

```
backend/
├── app/
│   ├── main.py              # FastAPI app entry point
│   ├── config.py            # Configuration settings
│   ├── database.py          # Database setup
│   ├── models.py            # SQLAlchemy models
│   ├── schemas.py           # Pydantic schemas
│   ├── utils.py             # Utility functions
│   └── routes/              # API endpoints
│       ├── auth.py          # Authentication
│       ├── projects.py      # Projects CRUD
│       ├── sprints.py       # Sprints CRUD
│       ├── tasks.py         # Tasks CRUD
│       ├── discussions.py   # Discussions
│       ├── marketplace.py   # Freelance marketplace
│       └── users.py         # User profiles
├── requirements.txt         # Python dependencies
├── .env.example             # Environment variables template
└── SETUP_GUIDE.ts          # Detailed setup instructions
```

## Database Schema

### Core Tables

- **user**: User accounts with roles (developer, product_owner, scrum_master, freelancer, admin)
- **profile**: Extended user profiles with skills and experience
- **project**: Projects with creator and members
- **sprint**: Sprint planning and tracking
- **task**: Individual tasks with status and priority
- **discussion**: Project discussions and comments

### Relationships

```
User (1) ──────→ (M) Profile
User (1) ──────→ (M) Project [creator]
User (M) ←────→ (M) Project [members - many-to-many]
Project (1) ──────→ (M) Sprint
Sprint (1) ──────→ (M) Task
User (1) ──────→ (M) Task [assignee]
Project (1) ──────→ (M) Discussion
User (1) ──────→ (M) ServiceRequest [creator]
ServiceRequest (1) ──────→ (M) ServiceApplication
User (1) ──────→ (M) ServiceApplication [freelancer]
```

## API Endpoints

### Authentication
```
POST   /api/auth/register      - Register new user
POST   /api/auth/login         - Login with email/password
POST   /api/auth/google        - Google OAuth login
POST   /api/auth/refresh       - Refresh JWT token
GET    /api/auth/me            - Get current user
```

### Projects
```
GET    /api/projects           - List user's projects
POST   /api/projects           - Create project
GET    /api/projects/{id}      - Get project details
PUT    /api/projects/{id}      - Update project
DELETE /api/projects/{id}      - Delete project
POST   /api/projects/{id}/members/{member_id}       - Add member
DELETE /api/projects/{id}/members/{member_id}       - Remove member
```

### Sprints
```
POST   /api/sprints            - Create sprint
GET    /api/sprints/{id}       - Get sprint
PUT    /api/sprints/{id}       - Update sprint
DELETE /api/sprints/{id}       - Delete sprint
GET    /api/sprints/project/{id} - List project sprints
```

### Tasks
```
POST   /api/tasks              - Create task
GET    /api/tasks/{id}         - Get task
PUT    /api/tasks/{id}         - Update task
DELETE /api/tasks/{id}         - Delete task
GET    /api/tasks/project/{id} - List project tasks
GET    /api/tasks/sprint/{id}  - List sprint tasks
```

See [SETUP_GUIDE.ts](./SETUP_GUIDE.ts) for complete API documentation.

## Configuration

Create a `.env` file in the backend directory:

```env
# Database
DATABASE_URL=mysql+pymysql://user:password@localhost:3306/scrumflow

# JWT
SECRET_KEY=your-super-secret-key-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Google OAuth (optional)
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret

# API
PROJECT_NAME=ScrumFlow
```

## Authentication

### JWT Bearer Token
Include JWT token in Authorization header for all authenticated requests:

```
Authorization: Bearer <token>
```

### Role-Based Access Control

Available roles:
- `developer` - Can view/edit assigned tasks
- `product_owner` - Can manage backlog and sprints
- `scrum_master` - Can manage sprints and team
- `freelancer` - Can apply for service requests
- `admin` - Full system access

## Development

### Run Tests
```bash
pytest
```

### Generate Database Migrations
```bash
alembic revision --autogenerate -m "Description"
alembic upgrade head
```

### Database Shell
```bash
mysql scrumflow -u scrumflow_user -p
```

## Deployment

### Docker
```bash
docker build -t scrumflow-backend .
docker run -p 8000:8000 --env-file .env scrumflow-backend
```

### Production Gunicorn
```bash
gunicorn -w 4 -k uvicorn.workers.UvicornWorker app.main:app
```

### Cloud Deployment
- AWS: EC2 + RDS + ALB
- Google Cloud: Cloud Run + Cloud SQL
- Heroku: See Procfile configuration
- Digital Ocean: App Platform

## Frontend Integration

The React frontend connects to this backend API. See [FRONTEND_INTEGRATION.ts](../FRONTEND_INTEGRATION.ts) for complete integration guide.

### Environment Setup
```env
VITE_API_URL=http://localhost:8000/api
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

## Troubleshooting

### MySQL Connection Error
- Verify MySQL is running
- Check DATABASE_URL format
- Test with: `mysql -u root -p -e "SHOW DATABASES;"`

### CORS Error
- Update CORS origins in `app/main.py`
- Ensure frontend URL is in allowed_origins

### JWT Authentication Failed
- Check SECRET_KEY is set
- Verify token format: `Bearer <token>`
- Check token expiration

### Google OAuth Not Working
- Verify GOOGLE_CLIENT_ID and SECRET in .env
- Check authorized redirect URIs in Google Cloud Console

## Performance & Security

### Recommended Optimizations
- Enable database query caching with Redis
- Use database indexes on frequently queried columns
- Implement rate limiting
- Add request validation
- Monitor API response times

### Security Best Practices
- Use strong SECRET_KEY
- Enable HTTPS in production
- Configure secure CORS
- Use environment variables for secrets
- Implement audit logging
- Regular security updates

## API Documentation

Interactive API docs available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Support & Documentation

- [Setup Guide](./SETUP_GUIDE.ts) - Complete setup instructions
- [Frontend Integration](../FRONTEND_INTEGRATION.ts) - Connect React frontend
- [API Reference](#api-endpoints) - Endpoint documentation

## License

MIT License - See LICENSE file for details

## Contributing

Contributions welcome! Please submit pull requests to the main repository.

---

**Backend Version**: 1.0.0  
**Last Updated**: February 2026  
**Status**: Production Ready ✅

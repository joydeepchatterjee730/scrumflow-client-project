/**
 * SCRUMFLOW BACKEND - FASTAPI + MYSQL SETUP GUIDE
 * Complete setup and deployment instructions
 */

export const BACKEND_SETUP = `

╔════════════════════════════════════════════════════════════════════════╗
║        SCRUMFLOW BACKEND - FastAPI + MySQL Setup Guide                ║
╚════════════════════════════════════════════════════════════════════════╝

PREREQUISITE REQUIREMENTS
=========================
- Python 3.10+
- MySQL 8.0+  (or MariaDB 10.5+)
- pip (Python package manager)
- Git

STEP 1: MySQL Database Setup
============================

1. Install MySQL:
   Windows: https://dev.mysql.com/downloads/mysql/
   Linux: sudo apt-get install mysql-server
   macOS: brew install mysql

2. Create database and user:
   mysql -u root -p
   
   -- Create database
   CREATE DATABASE scrumflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   
   -- Create user (change password!)
   CREATE USER 'scrumflow_user'@'localhost' IDENTIFIED BY 'scrumflow_password';
   
   -- Grant privileges
   GRANT ALL PRIVILEGES ON scrumflow.* TO 'scrumflow_user'@'localhost';
   FLUSH PRIVILEGES;
   EXIT;

3. Verify connection:
   mysql -u scrumflow_user -p scrumflow
   (password: scrumflow_password)

STEP 2: Backend Setup
====================

1. Navigate to backend directory:
   cd backend

2. Create virtual environment:
   python -m venv venv
   
   Activate on Windows:
   venv\\Scripts\\activate
   
   Activate on macOS/Linux:
   source venv/bin/activate

3. Install dependencies:
   pip install -r requirements.txt

4. Create .env file (copy from .env.example):
   cp .env.example .env
   
   Edit .env with your settings:
   - DATABASE_URL=mysql+pymysql://scrumflow_user:scrumflow_password@localhost:3306/scrumflow
   - SECRET_KEY=generate-a-random-secret-key-here
   - (Optional) GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET

5. Create database tables:
   python -c "from app.database import Base, engine; Base.metadata.create_all(bind=engine)"

6. Run development server:
   python app/main.py
   
   or
   
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

7. Verify API is running:
   - Visit http://localhost:8000
   - Visit http://localhost:8000/docs (Swagger UI)
   - Visit http://localhost:8000/health

STEP 3: Database Migrations (Using Alembic)
===========================================

1. Initialize Alembic:
   alembic init migrations

2. Edit migrations/env.py:
   from app.database import Base
   target_metadata = Base.metadata

3. Create initial migration:
   alembic revision --autogenerate -m "Initial migration"

4. Apply migrations:
   alembic upgrade head

5. Future migrations:
   alembic revision --autogenerate -m "Description"
   alembic upgrade head

STEP 4: Frontend Integration
============================

Update React app to use backend API:

1. Create .env file in frontend root:
   VITE_API_URL=http://localhost:8000/api

2. Replace localStorage auth with API-based auth
   (See FRONTEND_INTEGRATION.ts for complete code)

3. Update all API calls to use fetch/axios with Authorization header

STEP 5: OAuth Google Setup (Optional)
====================================

1. Go to https://console.cloud.google.com
2. Create new project: "ScrumFlow"
3. Enable Google+ API
4. Create OAuth 2.0 Credentials:
   - Application type: Web application
   - Authorized JavaScript origins:
     * http://localhost:5173
     * http://localhost:3000
   - Authorized redirect URIs:
     * http://localhost:8000/api/auth/google
5. Get Client ID and Secret, add to .env:
   GOOGLE_CLIENT_ID=your-client-id
   GOOGLE_CLIENT_SECRET=your-client-secret

PRODUCTION DEPLOYMENT
====================

1. Environment:
   - Change SECRET_KEY to cryptographically secure value
   - Set DEBUG=False
   - Update CORS origins to production domains
   - Use environment variables for all secrets

2. Database:
   - Use managed MySQL (AWS RDS, Google Cloud SQL, etc.)
   - Enable SSL connections
   - Set up automated backups
   - Configure network security groups

3. Application:
   - Use production ASGI server (Gunicorn + Uvicorn):
     gunicorn -w 4 -k uvicorn.workers.UvicornWorker app.main:app
   
   - Use Nginx as reverse proxy
   - Enable HTTPS/SSL
   - Use process manager (Supervisor, Systemd)

4. Deployment Options:
   - Docker: Create Dockerfile and docker-compose.yml
   - Heroku: Add Procfile and configuration
   - AWS: Use EC2, RDS, and ALB
   - GCP: Use Cloud Run and Cloud SQL

5. Monitoring:
   - Add logging (Python logging)
   - Monitor database performance
   - Set up error tracking (Sentry)
   - Monitor API response times

API ENDPOINTS SUMMARY
====================

Authentication:
POST   /api/auth/register           - Register new user
POST   /api/auth/login              - Login with email/password
POST   /api/auth/google             - Google OAuth login
POST   /api/auth/refresh            - Refresh JWT token
GET    /api/auth/me                 - Get current user

Projects:
GET    /api/projects                - List user's projects
POST   /api/projects                - Create project
GET    /api/projects/{id}           - Get project details
PUT    /api/projects/{id}           - Update project
DELETE /api/projects/{id}           - Delete project
POST   /api/projects/{id}/members/{member_id}   - Add member
DELETE /api/projects/{id}/members/{member_id}   - Remove member

Sprints:
POST   /api/sprints                 - Create sprint
GET    /api/sprints/{id}            - Get sprint details
PUT    /api/sprints/{id}            - Update sprint
DELETE /api/sprints/{id}            - Delete sprint
GET    /api/sprints/project/{id}    - List project sprints

Tasks:
POST   /api/tasks                   - Create task
GET    /api/tasks/{id}              - Get task
PUT    /api/tasks/{id}              - Update task
DELETE /api/tasks/{id}              - Delete task
GET    /api/tasks/project/{id}      - List project tasks
GET    /api/tasks/sprint/{id}       - List sprint tasks

Discussions:
POST   /api/discussions             - Create discussion
GET    /api/discussions/{id}        - Get discussion
PUT    /api/discussions/{id}        - Update discussion
DELETE /api/discussions/{id}        - Delete discussion
GET    /api/discussions/project/{id} - List project discussions

Marketplace:
POST   /api/marketplace/requests    - Create service request
GET    /api/marketplace/requests    - List open requests
GET    /api/marketplace/requests/{id}          - Get request
PUT    /api/marketplace/requests/{id}          - Update request
DELETE /api/marketplace/requests/{id}          - Delete request
POST   /api/marketplace/requests/{id}/close    - Close request
POST   /api/marketplace/applications           - Apply for request
GET    /api/marketplace/applications/{id}      - List applications
POST   /api/marketplace/applications/{id}/accept  - Accept application
POST   /api/marketplace/applications/{id}/reject  - Reject application
GET    /api/marketplace/freelancers             - List freelancers

Users:
GET    /api/users/me                - Get current user
PUT    /api/users/me                - Update current user
GET    /api/users/{id}              - Get user profile
GET    /api/users/me/profile        - Get my profile
PUT    /api/users/me/profile        - Update my profile
POST   /api/users/me/skills         - Add skill
DELETE /api/users/me/skills/{id}    - Delete skill
GET    /api/users/search/freelancers - Search freelancers
GET    /api/users/                  - List users (by role)

TROUBLESHOOTING
==============

Issue: "ModuleNotFoundError: No module named 'sqlalchemy'"
Fix: pip install -r requirements.txt

Issue: "Can't connect to MySQL"
Fix: 
- Verify MySQL is running
- Check DATABASE_URL in .env
- Ensure database exists: mysql -u root -p -e "SHOW DATABASES;"

Issue: "CORS error from frontend"
Fix:
- Check CORS origins in app/main.py
- Ensure frontend URL is in allowed_origins
- Restart backend server

Issue: "JWT token invalid"
Fix:
- Check SECRET_KEY is set in .env
- Verify token expiration time
- Check token format: "Bearer <token>"

Issue: "Google login not working"
Fix:
- Verify GOOGLE_CLIENT_ID and SECRET in .env
- Use google-auth library for proper verification
- Check frontend is sending token correctly

SECURITY CHECKLIST
==================
[ ] Generate new SECRET_KEY for production
[ ] Enable HTTPS/SSL
[ ] Set secure CORS origins
[ ] Use strong database password
[ ] Enable database SSL
[ ] Store secrets in environment variables
[ ] Implement rate limiting
[ ] Add request validation
[ ] Log security events
[ ] Regular security updates
[ ] Use database backups

PERFORMANCE TIPS
================
- Use database indexes on frequently queried fields
- Implement caching (Redis)
- Use connection pooling
- Monitor database queries
- Optimize N+1 query problems
- Use pagination for large datasets
- Enable compression on responses

NEXT STEPS
==========
1. Follow STEP 1-2 to set up backend
2. Follow STEP 4 to integrate with frontend
3. Run npm run dev for frontend
4. Test authentication with Google login
5. Test CRUD operations
6. Deploy to production
`;

export const QUICK_START = `
QUICK START (5 MINUTES)
======================

1. Create MySQL database:
   mysql -u root -p -e "CREATE DATABASE scrumflow CHARACTER SET utf8mb4;"

2. Update .env:
   DATABASE_URL=mysql+pymysql://root:password@localhost:3306/scrumflow
   SECRET_KEY=your-secret-key-here

3. Install and run:
   cd backend
   python -m venv venv
   source venv/bin/activate  (or venv\\Scripts\\activate on Windows)
   pip install -r requirements.txt
   python app/main.py

4. Visit: http://localhost:8000/docs

5. Test in frontend:
   Create .env: VITE_API_URL=http://localhost:8000/api
   npm run dev
`;

export {};

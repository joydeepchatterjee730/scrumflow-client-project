# Getting Started Guide

Start here! This guide walks you through setting up ScrumFlow from scratch.

## ⏱️ Time Estimates

- **Docker Setup**: 10-15 minutes
- **Manual Setup**: 20-30 minutes
- **Frontend Integration**: 30-45 minutes
- **Full End-to-End**: 1-2 hours

## 🎯 Step-by-Step Setup

### Step 1: Clone Repository (5 minutes)

```bash
# Clone the project
git clone https://github.com/yourusername/scrumflow-agile.git
cd scrumflow-agile

# Verify structure
ls -la  # You should see: backend/, src/, package.json, etc.
```

### Step 2: Choose Your Setup Method

#### ✅ OPTION A: Docker Setup (Recommended - 10 minutes)

Perfect for: Quick start, reproducible environment, no local MySQL installation needed

```bash
# 1. Navigate to backend
cd backend

# 2. Start services with Docker Compose
docker-compose up -d

# This starts:
# - MySQL database on 3306
# - FastAPI backend on 8000
# - Auto-initializes tables

# 3. Verify services are running
docker-compose ps
# Should show "healthy" status for both services

# 4. View logs if needed
docker-compose logs -f backend

# 5. In another terminal, set up frontend
cd ..  # Back to root
npm install
npm run dev
```

✅ Done! Visit:
- Frontend: http://localhost:5173
- API Docs: http://localhost:8000/docs

#### ✅ OPTION B: Manual Setup (20 minutes)

Perfect for: Learning, debugging, custom configuration

**2a. Install MySQL**

**macOS:**
```bash
brew install mysql
brew services start mysql
```

**Ubuntu/Debian:**
```bash
sudo apt-get install mysql-server
sudo systemctl start mysql
```

**Windows:**
- Download from https://dev.mysql.com/downloads/mysql/
- Run installer

**2b. Create Database**

```bash
# Connect to MySQL
mysql -u root -p

# Run in MySQL:
CREATE DATABASE scrumflow CHARACTER SET utf8mb4;
CREATE USER 'scrumflow_user'@'localhost' IDENTIFIED BY 'scrumflow_password';
GRANT ALL PRIVILEGES ON scrumflow.* TO 'scrumflow_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

**2c. Setup Python Backend**

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
source venv/bin/activate          # macOS/Linux
# or
venv\Scripts\activate             # Windows

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env

# Edit .env file - update DATABASE_URL:
# DATABASE_URL=mysql+pymysql://scrumflow_user:scrumflow_password@localhost:3306/scrumflow
nano .env  # or use your editor
```

**2d. Initialize Database Tables**

```bash
# Create all tables from models
python -c "from app.database import Base, engine; Base.metadata.create_all(bind=engine)"

# Verify tables were created
mysql -u scrumflow_user -p -D scrumflow -e "SHOW TABLES;"
```

**2e. Start Backend**

```bash
# Option 1: Using uvicorn directly
uvicorn app.main:app --reload --port 8000

# Option 2: Using Python module
python app/main.py
```

✅ Backend running at: http://localhost:8000

**2f. Setup Frontend**

In another terminal:

```bash
# Back to root directory
cd ..

# Install dependencies
npm install

# Create environment file
cp .env.example .env.local

# Start dev server
npm run dev
```

✅ Frontend running at: http://localhost:5173

### Step 3: Verify Everything is Working (5 minutes)

1. **Backend API**
   - Visit http://localhost:8000/docs
   - Should see Swagger API documentation
   - All endpoints listed

2. **Frontend**
   - Visit http://localhost:5173
   - Should see landing page or sign-in

3. **Database**
   ```bash
   mysql -u scrumflow_user -p -D scrumflow -e "SELECT COUNT(*) as table_count FROM information_schema.tables WHERE table_schema='scrumflow';"
   # Should show: 9
   ```

### Step 4: Test Authentication (10 minutes)

**Option A: Register via Frontend**

1. Go to http://localhost:5173
2. Click "Sign Up"
3. Enter:
   - Name: "John Doe"
   - Email: "john@example.com"
   - Password: "SecurePassword123"
4. Select Role: "Developer"
5. ✅ Should redirect to dashboard

**Option B: Test with cURL**

```bash
# Register
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Jane Doe",
    "email": "jane@example.com",
    "password": "SecurePassword123"
  }'

# Login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "jane@example.com",
    "password": "SecurePassword123"
  }'
```

### Step 5: Create Test Data (10 minutes)

**Via Frontend:**

1. Sign in with your account
2. Create a project:
   - Name: "My First Project"
   - Description: "Test project"
3. Create a sprint:
   - Name: "Sprint 1"
   - Goal: "Setup project"
4. Create a task:
   - Title: "Setup database"
   - Priority: High

**Via API:**

```bash
# Get token from login response, then:
TOKEN="your_token_here"

# Create project
curl -X POST http://localhost:8000/api/projects \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Project",
    "description": "Test via API"
  }'
```

## 📚 Next Steps

### After Basic Setup

1. **Read Documentation**
   - [PROJECT_README.md](./PROJECT_README.md) - Project overview
   - [backend/API_REFERENCE.md](./backend/API_REFERENCE.md) - All API endpoints

2. **Understand Architecture**
   - Frontend: React + TypeScript + Context API
   - Backend: FastAPI + SQLAlchemy + MySQL
   - Database: 9 tables with relationships

3. **Customize Configuration**
   - Update .env with your settings
   - Configure Google OAuth
   - Set API URL for production

4. **Frontend Integration**
   - Follow [FRONTEND_INTEGRATION_UPDATED.md](./FRONTEND_INTEGRATION_UPDATED.md)
   - Ensure API client is working
   - Test all main flows

## 🔍 Verification Checklist

- [ ] Backend running on port 8000
- [ ] Frontend running on port 5173
- [ ] Database tables created (9 tables)
- [ ] Can access API docs at /docs
- [ ] Can register new user
- [ ] Can login
- [ ] Can create project
- [ ] Can create sprint
- [ ] Can create task
- [ ] localStorage has `access_token`
- [ ] No CORS errors in console
- [ ] No database connection errors

## 🐛 Common Issues & Solutions

### "MySQL Connection refused"

```bash
# Check MySQL is running
sudo systemctl status mysql  # Linux
brew services list | grep mysql  # macOS

# If not running, start it
sudo systemctl start mysql  # Linux
brew services start mysql  # macOS
```

### "Address already in use (port 8000)"

```bash
# Find process using port 8000
lsof -i :8000  # macOS/Linux
netstat -ano | findstr :8000  # Windows

# Kill it
kill -9 <PID>  # macOS/Linux
taskkill /PID <PID> /F  # Windows

# Or use different port
uvicorn app.main:app --port 8001
```

### "ModuleNotFoundError: No module named 'app'"

```bash
# Make sure you're in backend directory
cd backend

# Activate venv
source venv/bin/activate  # or venv\Scripts\activate

# Run from backend dir
python -c "from app.database import Base, engine; Base.metadata.create_all(bind=engine)"
```

### "CORS error: Access-Control-Allow-Origin"

```bash
# Check CORS is configured in app/main.py
# Verify frontend URL is in allowed_origins

# For local development, should include:
# - http://localhost:5173
# - http://localhost:3000
# - http://localhost:8080
```

### "Google login not working"

1. Get Client ID from https://console.cloud.google.com
2. Add to .env.local: `VITE_GOOGLE_CLIENT_ID=your-id`
3. Add localhost to authorized origins in Google Console
4. Restart frontend: `npm run dev`

See [DEPLOYMENT_GUIDE.md](./backend/DEPLOYMENT_GUIDE.md#troubleshooting) for more solutions.

## 📖 Learning Path

### For Frontend Developers

1. **Day 1: Setup & Auth**
   - [ ] Complete Docker/Manual setup above
   - [ ] Test registration and login
   - [ ] Read [FRONTEND_INTEGRATION_UPDATED.md](./FRONTEND_INTEGRATION_UPDATED.md)

2. **Day 2: API Integration**
   - [ ] Create API client (src/utils/api.ts)
   - [ ] Update AuthContext to use endpoints
   - [ ] Test API calls in browser

3. **Day 3: Component Updates**
   - [ ] Update Project components to fetch from API
   - [ ] Update Task components to use API
   - [ ] Remove mock data imports

### For Backend Developers

1. **Day 1: Setup & Verification**
   - [ ] Complete backend setup
   - [ ] Verify all tables created
   - [ ] Check API docs at /docs

2. **Day 2: Understanding Models**
   - [ ] Read [backend/app/models.py](./backend/app/models.py)
   - [ ] Understand relationships
   - [ ] Query database directly

3. **Day 3: API Development**
   - [ ] Read [backend/API_REFERENCE.md](./backend/API_REFERENCE.md)
   - [ ] Test endpoints with cURL
   - [ ] Review database queries

### For DevOps/Deployment

1. **Week 1: Local Setup**
   - [ ] Complete Docker setup
   - [ ] Understand containers
   - [ ] Test docker-compose

2. **Week 2: Production Planning**
   - [ ] Read [DEPLOYMENT_GUIDE.md](./backend/DEPLOYMENT_GUIDE.md)
   - [ ] Choose hosting platform
   - [ ] Plan database strategy

3. **Week 3: Deployment**
   - [ ] Set up production environment
   - [ ] Deploy backend
   - [ ] Deploy frontend
   - [ ] Configure monitoring

## 🎯 Common Tasks

### Add Google OAuth

1. Get credentials: https://console.cloud.google.com
2. Update .env.local:
   ```env
   VITE_GOOGLE_CLIENT_ID=your-client-id
   ```
3. Update backend/app/config.py with secrets (production only)
4. Restart frontend

### Change Database Password

1. Update MySQL user password:
   ```bash
   mysql -u root -p
   ALTER USER 'scrumflow_user'@'localhost' IDENTIFIED BY 'new_password';
   FLUSH PRIVILEGES;
   ```

2. Update `.env` DATABASE_URL:
   ```env
   DATABASE_URL=mysql+pymysql://scrumflow_user:new_password@localhost:3306/scrumflow
   ```

3. Restart backend

### Add Database Index

```bash
mysql -u scrumflow_user -p -D scrumflow

# Add index for common queries
ALTER TABLE task ADD INDEX idx_sprint_id (sprint_id);
ALTER TABLE task ADD INDEX idx_assignee_id (assignee_id);

# Verify
SHOW INDEX FROM task;
```

## 📞 Getting Help

### Resources

- **General Questions**: See [DOCUMENTATION.md](./DOCUMENTATION.md)
- **API Questions**: Check [backend/API_REFERENCE.md](./backend/API_REFERENCE.md)
- **Deployment Questions**: Read [backend/DEPLOYMENT_GUIDE.md](./backend/DEPLOYMENT_GUIDE.md)
- **Frontend Questions**: Review [FRONTEND_INTEGRATION_UPDATED.md](./FRONTEND_INTEGRATION_UPDATED.md)

### Debugging

1. Check logs:
   ```bash
   docker-compose logs backend  # If using Docker
   # or
   tail -f /var/log/scrumflow.log  # If using systemd
   ```

2. Check API:
   ```bash
   curl http://localhost:8000/api/health
   ```

3. Check database:
   ```bash
   mysql -u scrumflow_user -p -D scrumflow
   SHOW TABLES;
   SELECT COUNT(*) FROM user;
   ```

4. Check browser console:
   - Press F12
   - Check Network tab for API calls
   - Check Console for errors

## ✅ Setup Complete!

You now have:
- ✅ FastAPI backend running
- ✅ MySQL database with tables
- ✅ React frontend running
- ✅ JWT authentication working
- ✅ API endpoints ready
- ✅ All systems connected

**What's Next?**

1. **Develop**: Build features using the API
2. **Test**: Test all functionality end-to-end
3. **Deploy**: Follow [DEPLOYMENT_GUIDE.md](./backend/DEPLOYMENT_GUIDE.md) for production
4. **Monitor**: Set up logging and monitoring
5. **Scale**: Add performance optimizations

---

## Quick Command Reference

```bash
# Backend
cd backend
docker-compose up -d              # Start with Docker
python app/main.py                # Start manually
pip install -r requirements.txt   # Install deps
alembic revision --autogenerate   # Create migration

# Frontend
npm install                       # Install deps
npm run dev                       # Start dev server
npm run build                     # Build for production
npm test                          # Run tests

# Database
mysql -u scrumflow_user -p       # Connect MySQL
SHOW TABLES;                      # List tables
SELECT * FROM user;              # Query users

# Docker
docker-compose up -d             # Start all services
docker-compose down              # Stop all services
docker-compose logs -f           # View logs
docker-compose ps                # Check status
```

---

**Last Updated**: February 2024  
**Version**: 1.0.0  
**Status**: Production Ready ✅

Congratulations on setting up ScrumFlow! 🎉

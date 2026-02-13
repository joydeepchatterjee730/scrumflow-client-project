# ScrumFlow Backend - Deployment & Operations Guide

## Table of Contents

1. [Local Development Setup](#local-development-setup)
2. [Production Deployment](#production-deployment)
3. [Database Management](#database-management)
4. [Monitoring & Maintenance](#monitoring--maintenance)
5. [Troubleshooting](#troubleshooting)
6. [Performance Tuning](#performance-tuning)
7. [Security Hardening](#security-hardening)

---

## Local Development Setup

### Quick Start (Using Docker)

```bash
# Navigate to backend directory
cd backend

# Build and start services
docker-compose up -d

# Wait for MySQL to be ready (should be healthy in 10-15 seconds)
docker-compose exec backend python -c "from app.database import Base, engine; Base.metadata.create_all(bind=engine)"

# View logs
docker-compose logs -f backend
```

Access:
- API Docs: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- Health: http://localhost:8000/api/health

### Manual Setup (Without Docker)

#### 1. Install MySQL

**macOS:**
```bash
brew install mysql
brew services start mysql
mysql -u root
```

**Ubuntu/Debian:**
```bash
sudo apt-get install mysql-server
sudo systemctl start mysql
sudo mysql
```

**Windows:**
- Download from https://dev.mysql.com/downloads/mysql/
- Run installer and follow wizard

#### 2. Create Database

```sql
-- Connect as root
mysql -u root -p

-- Create database
CREATE DATABASE scrumflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user
CREATE USER 'scrumflow_user'@'localhost' IDENTIFIED BY 'strong_password_here';

-- Grant permissions
GRANT ALL PRIVILEGES ON scrumflow.* TO 'scrumflow_user'@'localhost';
FLUSH PRIVILEGES;

-- Verify
USE scrumflow;
SHOW TABLES;
```

#### 3. Setup Python Environment

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv

# Activate environment
# macOS/Linux:
source venv/bin/activate

# Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

#### 4. Configure Environment

```bash
# Copy example to actual env file
cp .env.example .env

# Edit .env file
nano .env  # or use your editor

# Update DATABASE_URL:
DATABASE_URL=mysql+pymysql://scrumflow_user:strong_password_here@localhost:3306/scrumflow
```

#### 5. Initialize Database Tables

```bash
python -c "from app.database import Base, engine; Base.metadata.create_all(bind=engine)"
```

#### 6. Run Development Server

```bash
# Using uvicorn directly
uvicorn app.main:app --reload --port 8000

# Or using Python:
python app/main.py
```

Server running at: http://localhost:8000

---

## Production Deployment

### Option 1: AWS Deployment (Recommended for Scale)

#### Architecture
```
Application Load Balancer (ALB)
         ↓
    Auto Scaling Group
         ↓
    EC2 Instances (FastAPI)
         ↓
    RDS MySQL
```

#### Step-by-Step Deployment

**1. Create RDS MySQL Database**

```bash
# AWS Console → RDS → Create Database
# - Engine: MySQL 8.0
# - Instance class: db.t3.micro (free tier)
# - Allocated storage: 20 GB
# - Database name: scrumflow
# - Master username: admin
# - Create database user: scrumflow_user

# Get endpoint after creation (takes 5-10 minutes)
# Example: scrumflow.c9akciq32.us-east-1.rds.amazonaws.com
```

**2. Security Group Configuration**

```bash
# Allow inbound on port 3306 from EC2 security group
# Allow inbound on port 8000 from ALB security group
```

**3. Launch EC2 Instance**

```bash
# AWS Console → EC2 → Launch Instance
# - AMI: Ubuntu Server 22.04 LTS
# - Instance type: t3.micro
# - Security group: Allow SSH (22), ALB (8000)

# Connect to instance
ssh -i your-key.pem ubuntu@your-instance-ip

# Update system
sudo apt update && sudo apt upgrade -y

# Install Python and dependencies
sudo apt install -y python3.11 python3-pip python3-venv git

# Clone repository
git clone <your-repo> scrumflow-backend
cd scrumflow-backend/backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cat > .env << EOF
DATABASE_URL=mysql+pymysql://scrumflow_user:PASSWORD@scrumflow.c9akciq32.us-east-1.rds.amazonaws.com:3306/scrumflow
SECRET_KEY=$(python3 -c 'import secrets; print(secrets.token_urlsafe(32))')
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
PROJECT_NAME=ScrumFlow
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
EOF

# Initialize database tables
python3 -c "from app.database import Base, engine; Base.metadata.create_all(bind=engine)"

# Run with Gunicorn
pip install gunicorn
gunicorn -w 4 -k uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:8000 \
  --access-logfile - \
  --error-logfile - \
  app.main:app
```

**4. Setup Systemd Service (for auto-restart)**

```bash
sudo cat > /etc/systemd/system/scrumflow.service << EOF
[Unit]
Description=ScrumFlow FastAPI Backend
After=network.target

[Service]
Type=notify
User=ubuntu
WorkingDirectory=/home/ubuntu/scrumflow-backend/backend
Environment="PATH=/home/ubuntu/scrumflow-backend/backend/venv/bin"
EnvironmentFile=/home/ubuntu/scrumflow-backend/backend/.env
ExecStart=/home/ubuntu/scrumflow-backend/backend/venv/bin/gunicorn \
  -w 4 \
  -k uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:8000 \
  app.main:app
Restart=on-failure

[Install]
WantedBy=multi-user.target
EOF

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable scrumflow
sudo systemctl start scrumflow

# Check status
sudo systemctl status scrumflow
sudo journalctl -u scrumflow -f
```

**5. Setup Application Load Balancer**

```bash
# AWS Console → EC2 → Load Balancers → Create Application Load Balancer
# - Name: scrumflow-alb
# - Scheme: Internet-facing
# - Listeners: HTTP (80) → Target Group

# Create target group
# - Health check path: /api/health
# - Health check interval: 30s
# - Healthy threshold: 2
# - Unhealthy threshold: 3

# Register EC2 instance in target group
```

**6. Setup Auto Scaling (Optional)**

```bash
# AWS Console → Auto Scaling → Create Launch Template
# - Use EC2 instance AMI
# - Configure scaling policy: min 1, max 3, target 1

# Creates/destroys instances based on load
```

**7. Setup CloudWatch Monitoring**

```bash
# AWS Console → CloudWatch → Create Dashboard
# Monitor:
# - EC2 CPU utilization
# - RDS connections
# - ALB response time
# - Error rates

# Create alarms for:
# - High CPU (>80%)
# - Database connections (>80 max)
# - Response time (>500ms)
```

### Option 2: Google Cloud Platform (Cloud Run + Cloud SQL)

#### Step-by-Step Deployment

**1. Create Cloud SQL MySQL**

```bash
# Create instance
gcloud sql instances create scrumflow \
  --database-version=MYSQL_8_0 \
  --tier=db-f1-micro \
  --region=us-central1

# Create database
gcloud sql databases create scrumflow \
  --instance=scrumflow \
  --charset=utf8mb4

# Create user
gcloud sql users create scrumflow_user \
  --instance=scrumflow \
  --password=your-secure-password
```

**2. Build and Push Docker Image**

```bash
# Set project ID
export PROJECT_ID=your-gcp-project

# Build image
docker build -t gcr.io/$PROJECT_ID/scrumflow-backend .

# Push to Container Registry
docker push gcr.io/$PROJECT_ID/scrumflow-backend
```

**3. Deploy to Cloud Run**

```bash
# Deploy service
gcloud run deploy scrumflow-backend \
  --image=gcr.io/$PROJECT_ID/scrumflow-backend \
  --platform=managed \
  --region=us-central1 \
  --allow-unauthenticated \
  --memory=512Mi \
  --cpu=1 \
  --set-env-vars DATABASE_URL="mysql+pymysql://scrumflow_user:password@cloudsql_ip/scrumflow" \
  --set-env-vars SECRET_KEY="$(python3 -c 'import secrets; print(secrets.token_urlsafe(32))')" \
  --max-instances=10
```

**4. Configure Cloud SQL Proxy**

```bash
# Connect from Cloud Run to Cloud SQL
gcloud run services update scrumflow-backend \
  --add-cloudsql-instances=project:us-central1:scrumflow
```

### Option 3: Heroku Deployment (Simple & Fast)

**1. Prepare Application**

```bash
# Create Procfile in backend directory
echo "web: gunicorn -w 4 -k uvicorn.workers.UvicornWorker app.main:app" > Procfile

# Create runtime.txt
echo "python-3.11.9" > runtime.txt

# Add gunicorn to requirements.txt
echo "gunicorn==21.2.0" >> requirements.txt
```

**2. Deploy**

```bash
# Login to Heroku
heroku login

# Create app
heroku create scrumflow-backend

# Add MySQL add-on (free tier available)
heroku addons:create cleardb:ignite  # or jawsdb:kitefin

# Set environment variables
heroku config:set SECRET_KEY="$(python3 -c 'import secrets; print(secrets.token_urlsafe(32))')"
heroku config:set ALGORITHM=HS256
heroku config:set ACCESS_TOKEN_EXPIRE_MINUTES=30

# Deploy
git push heroku main

# View logs
heroku logs --tail
```

### Option 4: Docker Deployment (Any Host)

**1. Build Image**

```bash
cd backend
docker build -t scrumflow-backend:latest .
```

**2. Run Container**

```bash
# Create external volume for persistence
docker volume create scrumflow-db

# Run with docker-compose
docker-compose -f docker-compose.yml up -d

# Or run standalone
docker run -d \
  --name scrumflow-api \
  -p 8000:8000 \
  --env-file .env \
  -v scrumflow-logs:/var/log/app \
  scrumflow-backend:latest
```

**3. Production Docker Compose**

```yaml
# See docker-compose.yml for example
# Note: Update MySQL passwords for production!
```

---

## Database Management

### Backup & Recovery

**Automated Backups**

```bash
# Create backup script
cat > backup.sh << 'EOF'
#!/bin/bash

DB_NAME="scrumflow"
DB_USER="scrumflow_user"
BACKUP_DIR="/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# Create backup
mysqldump -u $DB_USER -p \
  $DB_NAME > $BACKUP_DIR/scrumflow_$DATE.sql

# Compress
gzip $BACKUP_DIR/scrumflow_$DATE.sql

# Keep only last 7 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete

echo "Backup completed: $BACKUP_DIR/scrumflow_$DATE.sql.gz"
EOF

chmod +x backup.sh

# Schedule with crontab
crontab -e
# Add: 0 2 * * * /home/ubuntu/scrumflow-backend/backend/backup.sh
```

**Manual Backup**

```bash
# Backup
mysqldump -u scrumflow_user -p scrumflow > backup.sql

# Restore
mysql -u scrumflow_user -p scrumflow < backup.sql

# Backup to remote storage (S3)
aws s3 cp backup.sql s3://your-bucket/scrumflow/backup.sql
```

### Database Optimization

```sql
-- Add indexes for common queries
ALTER TABLE user ADD INDEX idx_email (email);
ALTER TABLE project ADD INDEX idx_created_by (created_by);
ALTER TABLE task ADD INDEX idx_sprint_id (sprint_id);
ALTER TABLE task ADD INDEX idx_assignee_id (assignee_id);

-- Analyze tables
ANALYZE TABLE user, project, task, sprint, discussion;

-- Check table size
SELECT 
  TABLE_NAME,
  ROUND(((DATA_LENGTH + INDEX_LENGTH) / 1024 / 1024), 2) AS SIZE_MB
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = 'scrumflow'
ORDER BY SIZE_MB DESC;
```

### Database Migrations (Using Alembic)

```bash
# Initialize Alembic (one-time)
alembic init migrations

# Update alembic/env.py to use app.models

# Create migration
alembic revision --autogenerate -m "Add description here"

# Apply migration
alembic upgrade head

# Rollback if needed
alembic downgrade -1
```

---

## Monitoring & Maintenance

### Health Monitoring

```bash
# Health check endpoint
GET http://your-api/api/health

# Returns:
{
  "status": "healthy",
  "timestamp": "2024-02-10T10:30:00Z",
  "database": "connected"
}
```

### Logging

**Configure Logging**

```python
# In app/main.py
import logging

logging.basicConfig(
  level=logging.INFO,
  format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
  handlers=[
    logging.FileHandler('/var/log/scrumflow.log'),
    logging.StreamHandler()
  ]
)
```

**Log Aggregation**

```bash
# Use ELK stack (Elasticsearch, Logstash, Kibana)
# Or: Datadog, New Relic, LogRocket, etc.

# Monitor logs for errors
tail -f /var/log/scrumflow.log | grep ERROR
```

### Database Monitoring

```sql
-- Monitor active connections
SHOW PROCESSLIST;

-- Check slow query log
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 2;

-- View max connections
SHOW VARIABLES LIKE 'max_connections';

-- Monitor query performance
SELECT * FROM performance_schema.events_statements_summary_by_digest;
```

---

## Troubleshooting

### Common Issues

**Issue: Database Connection Failed**

```python
# Check DATABASE_URL format
# mysql+pymysql://user:password@host:port/database

# Verify MySQL is running
sudo systemctl status mysql

# Test connection
python -c "
from app.database import engine
engine.connect()
print('Connected successfully!')
"
```

**Issue: JWT Authentication Errors**

```python
# Verify SECRET_KEY is set
echo $SECRET_KEY

# Regenerate if needed
python3 -c 'import secrets; print(secrets.token_urlsafe(32))'

# Update .env and restart server
```

**Issue: CORS Errors**

```python
# Check CORS configuration in app/main.py
# Update allowed_origins for your domain

# For local development:
allowed_origins = [
  "http://localhost:3000",
  "http://localhost:5173",
  "http://localhost:8080"
]

# For production:
allowed_origins = [
  "https://your-domain.com"
]
```

**Issue: High Memory Usage**

```bash
# Check process memory
ps aux | grep uvicorn

# Monitor with top
top -p $(pgrep -f 'uvicorn')

# Solution: Reduce worker count or increase server memory
gunicorn -w 2 -k uvicorn.workers.UvicornWorker app.main:app  # Reduced from 4
```

---

## Performance Tuning

### Database Level

```sql
-- Optimize queries with EXPLAIN
EXPLAIN SELECT * FROM task WHERE sprint_id = 1;

-- Add missing indexes
ALTER TABLE task ADD INDEX idx_project_id (project_id);

-- Update table statistics
ANALYZE TABLE task;

-- Set appropriate connection pool size
-- In SQLAlchemy: pool_size=20, max_overflow=0
```

### Application Level

```python
# Connection pooling
from sqlalchemy import create_engine
engine = create_engine(
  DATABASE_URL,
  pool_size=20,
  max_overflow=0,
  pool_recycle=3600,
  pool_pre_ping=True
)

# Database query optimization
# Use select() with relationships eagerly loaded
from sqlalchemy import select
stmt = select(Project).options(
  selectinload(Project.sprints),
  selectinload(Project.members)
)

# Add caching with Redis
from redis import Redis
cache = Redis(host='localhost', port=6379)
```

### API Level

```python
# Response compression
from fastapi.middleware.gzip import GZIPMiddleware
app.add_middleware(GZIPMiddleware, minimum_size=1000)

# Rate limiting
from slowapi import Limiter
limiter = Limiter(key_func=get_remote_address)

# Async operations for I/O
@app.get("/projects")
async def list_projects():  # async increases throughput
  return await db.projects.find()

# Pagination for large datasets
@app.get("/projects")
def list_projects(skip: int = 0, limit: int = 10):
  return db.query(Project).offset(skip).limit(limit).all()
```

### Infrastructure Level

```bash
# Horizontal scaling
# Add more instances behind load balancer

# Enable CDN for static assets
# CloudFront (AWS), Cloud CDN (GCP), Cloudflare

# Use read replicas for database
# AWS RDS Read Replicas
# Google Cloud SQL High Availability

# Implement caching layer
# Redis for session/query caching
```

---

## Security Hardening

### Authentication & Authorization

```python
# Use strong SECRET_KEY
SECRET_KEY = secrets.token_urlsafe(32)  # Never use default

# Implement rate limiting on auth endpoints
@app.post("/auth/login")
@limiter.limit("5/minute")
async def login(credentials):
  # Prevent brute force attacks
  pass

# Add CSRF protection if using sessions
# Implement API key management for service-to-service auth
```

### HTTPS & TLS

```bash
# Get free SSL with Let's Encrypt
sudo apt install certbot python3-certbot-nginx

# Renew certificates automatically
sudo certbot renew --quiet

# Configure strong TLS
# Use TLS 1.2 minimum
# Disable weak ciphers
```

### Database Security

```sql
-- Use secure passwords
ALTER USER 'scrumflow_user'@'localhost' 
IDENTIFIED BY 'very_strong_password_123!@#';

-- Limit host access
CREATE USER 'scrumflow_user'@'192.168.1.%' 
IDENTIFIED BY 'password';

-- Revoke unnecessary privileges
REVOKE FILE, SUPER, REPLICATION SLAVE ON *.* FROM 'scrumflow_user'@'localhost';

-- Enable SSL for database connections
-- Require SSL: REQUIRE SSL

-- Enable query audit logging
SET GLOBAL general_log = 'ON';
```

### API Security

```python
# Input validation (Pydantic handles this)
from pydantic import EmailStr, Field

class UserCreate(BaseModel):
  email: EmailStr
  password: Field(..., min_length=8)

# SQL injection protection (SQLAlchemy ORM handles this)
# Always use parameterized queries - never f-strings in SQL

# XSS protection (return JSON, not HTML)
# CORS only from trusted domains

# OWASP Top 10 considerations
# 1. Injection - Use ORM
# 2. Broken Auth - Use JWT + strong passwords
# 3. Sensitive Data - Use HTTPS + password hashing
# 4. XML/XXE - Don't parse untrusted XML
# 5. Broken Access Control - Implement authorization checks
# 6. Security Misconfiguration - Use secure defaults
# 7. XSS - Return data as JSON
# 8. Insecure Deserialization - Validate Pydantic schemas
# 9. Components with Known Vulnerabilities - Keep dependencies updated
# 10. Insufficient Logging - Implement comprehensive logging
```

### Infrastructure Security

```bash
# Firewall configuration
sudo ufw enable
sudo ufw allow 22/tcp   # SSH only from trusted IPs
sudo ufw allow 443/tcp  # HTTPS
sudo ufw deny 3306      # MySQL not exposed

# Security updates
sudo apt install unattended-upgrades
sudo dpkg-reconfigure unattended-upgrades

# SSH hardening
# Disable password auth, use keys only
# Change default port 22
# Limit connection attempts

# Network segmentation
# Database in private subnet
# API in application subnet
# ALB in public subnet
```

---

## Monitoring Checklist

- [ ] Health check endpoint responding
- [ ] Error logs being collected
- [ ] Database backups scheduled
- [ ] Performance metrics tracked
- [ ] Security logs enabled
- [ ] SSL certificate valid
- [ ] CORS correctly configured
- [ ] Rate limiting working
- [ ] Database indexes optimized
- [ ] Secrets in environment variables (not code)

## Pre-Production Checklist

- [ ] SECRET_KEY changed from default
- [ ] DATABASE_URL points to production database
- [ ] HTTPS enabled
- [ ] CORS configured for production domain
- [ ] Logging configured
- [ ] Backups automated
- [ ] Monitoring alerts set up
- [ ] Security audit completed
- [ ] Performance tests passed
- [ ] Database optimized (indexes, statistics)
- [ ] Rate limiting enabled
- [ ] Error handling comprehensive

---

## Support

For issues, check:
1. Logs: `journalctl -u scrumflow -f` or Docker Compose logs
2. Database: `mysql scrumflow -e "SHOW TABLES;"`
3. API Health: `curl http://localhost:8000/api/health`
4. Docs: `http://localhost:8000/docs`

Contact: support@scrumflow.dev

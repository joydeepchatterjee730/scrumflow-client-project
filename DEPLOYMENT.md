# ScrumFlow Premium SaaS - Deployment Guide

## Overview

ScrumFlow Premium is a production-ready SaaS platform built with FastAPI (backend) and React (frontend). This guide covers deployment to production environments.

## Architecture

```
Frontend (React + TypeScript + Tailwind)
    |
    | HTTP/WebSocket
    v
Backend (FastAPI + Python)
    |
    | SQLAlchemy ORM
    v
Database (MySQL)
    |
    v
GitHub Integration (Webhooks + API)
```

## Prerequisites

### System Requirements
- **CPU**: 2+ cores (4+ recommended)
- **RAM**: 4GB+ (8GB+ recommended)
- **Storage**: 20GB+ SSD
- **OS**: Linux (Ubuntu 20.04+ recommended) or Windows Server

### Software Dependencies
- Python 3.11+
- Node.js 18+
- MySQL 8.0+
- Nginx (recommended for production)
- Docker & Docker Compose (optional)

## Environment Setup

### 1. Clone Repository
```bash
git clone https://github.com/your-org/scrumflow-premium.git
cd scrumflow-premium
```

### 2. Backend Setup
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Environment configuration
cp .env.example .env
# Edit .env with your values (see Environment Variables section)
```

### 3. Frontend Setup
```bash
cd ../frontend

# Install dependencies
npm install

# Environment configuration
cp .env.example .env.local
# Edit .env.local with your values
```

### 4. Database Setup
```sql
-- Create MySQL database
CREATE DATABASE scrumflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user (optional, you can use root)
CREATE USER 'scrumflow'@'localhost' IDENTIFIED BY 'secure_password';
GRANT ALL PRIVILEGES ON scrumflow.* TO 'scrumflow'@'localhost';
FLUSH PRIVILEGES;
```

## Environment Variables

### Backend (.env)
```env
# Database Configuration
DATABASE_URL=mysql+pymysql://scrumflow:secure_password@localhost:3306/scrumflow

# JWT Configuration
SECRET_KEY=your-super-secret-key-change-this-in-production-256-bits-minimum
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

# Google OAuth (Optional)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# GitHub Integration
GITHUB_TOKEN=github_pat_your_github_personal_access_token
GITHUB_OWNER=your-github-username
GITHUB_REPO=your-repository-name
GITHUB_WEBHOOK_SECRET=your-webhook-secret-key
GITHUB_WEBHOOK_URL=https://your-domain.com/api/github-api/webhook

# Application Configuration
API_V1_STR=/api
PROJECT_NAME=ScrumFlow
ENVIRONMENT=production
DEBUG=false

# CORS Origins (comma-separated)
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
```

### Frontend (.env.local)
```env
VITE_API_BASE_URL=https://your-domain.com/api
VITE_WS_URL=ws://your-domain.com/ws
VITE_APP_NAME=ScrumFlow Premium
VITE_APP_VERSION=1.0.0
```

## Production Deployment

### Option 1: Direct Deployment

#### Backend Deployment
```bash
cd backend

# Run database migrations
alembic upgrade head

# Start production server
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

#### Frontend Deployment
```bash
cd frontend

# Build for production
npm run build

# Serve with Nginx or similar
# The build output will be in dist/
```

#### Nginx Configuration
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # Frontend
    location / {
        root /path/to/frontend/dist;
        try_files $uri $uri/ /index.html;
    }
    
    # Backend API
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # WebSocket support
    location /ws/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Option 2: Docker Deployment

#### Dockerfile (Backend)
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["gunicorn", "app.main:app", "-w", "4", "-k", "uvicorn.workers.UvicornWorker", "--bind", "0.0.0.0:8000"]
```

#### Dockerfile (Frontend)
```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

#### Docker Compose
```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=mysql+pymysql://scrumflow:password@db:3306/scrumflow
      - SECRET_KEY=your-secret-key
    depends_on:
      - db
    volumes:
      - ./backend/logs:/app/logs

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

  db:
    image: mysql:8.0
    environment:
      MYSQL_DATABASE: scrumflow
      MYSQL_USER: scrumflow
      MYSQL_PASSWORD: password
      MYSQL_ROOT_PASSWORD: rootpassword
    volumes:
      - mysql_data:/var/lib/mysql
    ports:
      - "3306:3306"

volumes:
  mysql_data:
```

### Option 3: Cloud Deployment

#### AWS (Elastic Beanstalk)
1. Create EB application
2. Use Docker platform
3. Deploy with Docker Compose
4. Configure environment variables
5. Set up RDS for MySQL

#### Google Cloud (App Engine)
1. Use Cloud Build for containerization
2. Deploy to App Engine Standard
3. Use Cloud SQL for MySQL
4. Configure Cloud Build triggers

#### DigitalOcean (App Platform)
1. Create app components
2. Link GitHub repository
3. Configure environment variables
4. Deploy with automatic builds

## SSL/TLS Configuration

### Let's Encrypt (Recommended)
```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### Manual SSL
1. Obtain SSL certificate from your provider
2. Upload certificate files to server
3. Update Nginx configuration

## Monitoring and Logging

### Application Logs
```bash
# Backend logs
tail -f backend/scrumflow.log

# Nginx logs
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

### Health Checks
- Backend: `GET /health`
- Database: Monitor connection pool
- WebSockets: Test connection endpoint

### Performance Monitoring
- Use APM tools (New Relic, DataDog)
- Monitor database queries
- Track API response times
- Set up alerts for errors

## Security Best Practices

### Production Security Checklist
- [ ] Use strong, unique secrets
- [ ] Enable HTTPS everywhere
- [ ] Set up firewall rules
- [ ] Regular security updates
- [ ] Database backups
- [ ] Rate limiting on API
- [ ] Input validation
- [ ] CORS properly configured
- [ ] JWT tokens with expiration
- [ ] Environment variables secured

### Database Security
```sql
-- Create read-only user for reporting
CREATE USER 'scrumflow_readonly'@'localhost' IDENTIFIED BY 'readonly_password';
GRANT SELECT ON scrumflow.* TO 'scrumflow_readonly'@'localhost';

-- Regular backups
mysqldump -u root -p scrumflow > backup_$(date +%Y%m%d_%H%M%S).sql
```

## Performance Optimization

### Backend Optimization
- Use connection pooling
- Enable query caching
- Optimize database indexes
- Implement rate limiting
- Use CDN for static assets

### Frontend Optimization
- Enable gzip compression
- Use service workers
- Implement lazy loading
- Optimize bundle size
- Use HTTP/2

## Troubleshooting

### Common Issues

#### Database Connection Failed
```bash
# Check MySQL status
sudo systemctl status mysql

# Test connection
mysql -u scrumflow -p -h localhost scrumflow
```

#### WebSocket Connection Issues
- Check firewall settings
- Verify Nginx proxy configuration
- Test with WebSocket client tools

#### Frontend Build Failures
```bash
# Clear cache
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

#### Backend Import Errors
```bash
# Reinstall dependencies
pip uninstall -r requirements.txt -y
pip install -r requirements.txt
```

## Backup and Recovery

### Database Backup Script
```bash
#!/bin/bash
# backup.sh
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/scrumflow"
mkdir -p $BACKUP_DIR

mysqldump -u root -p scrumflow > $BACKUP_DIR/backup_$DATE.sql
gzip $BACKUP_DIR/backup_$DATE.sql

# Keep only last 7 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete
```

### Application Backup
```bash
# Backup configuration files
tar -czf backup_config_$(date +%Y%m%d).tar.gz \
  backend/.env \
  frontend/.env.local \
  nginx.conf
```

## Scaling Considerations

### Horizontal Scaling
- Load balancer configuration
- Multiple backend instances
- Database read replicas
- Redis for session storage

### Vertical Scaling
- Increase CPU/RAM resources
- Optimize database queries
- Implement caching layers

## Support and Maintenance

### Regular Maintenance Tasks
- Weekly: Check logs and performance metrics
- Monthly: Update dependencies and security patches
- Quarterly: Review and optimize database performance
- Annually: Security audit and infrastructure review

### Emergency Procedures
1. Service outage checklist
2. Database recovery procedures
3. Rollback strategies
4. Communication templates

## Conclusion

This deployment guide covers the essential steps for deploying ScrumFlow Premium to production. For specific cloud providers or additional requirements, adapt the configurations accordingly.

For support or questions, refer to the GitHub repository or contact the development team.

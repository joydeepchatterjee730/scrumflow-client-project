# ScrumFlow Backend Deployment Guide

## Production Deployment

### Prerequisites
- Python 3.8+
- MySQL 8.0+
- Redis (optional, for caching)
- Nginx (recommended)
- SSL Certificate

### Environment Setup

1. **Create Production Environment**
```bash
# Create production directory
mkdir /opt/scrumflow
cd /opt/scrumflow

# Clone repository
git clone <repository-url> .

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r backend/requirements.txt
```

2. **Environment Variables**
```bash
# Create .env file
cat > backend/.env << EOF
DATABASE_URL=mysql+pymysql://username:password@localhost:3306/scrumflow
SECRET_KEY=your-super-secure-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
API_V1_STR=/api
PROJECT_NAME=ScrumFlow
EOF
```

3. **Database Setup**
```bash
# Create database
mysql -u root -p
CREATE DATABASE scrumflow;
CREATE USER 'scrumflow'@'localhost' IDENTIFIED BY 'secure_password';
GRANT ALL PRIVILEGES ON scrumflow.* TO 'scrumflow'@'localhost';
FLUSH PRIVILEGES;
EXIT;

# Run migrations (if using Alembic)
cd backend
alembic upgrade head
```

### Gunicorn Configuration

1. **Create Gunicorn config file**
```bash
cat > gunicorn.conf.py << EOF
bind = "127.0.0.1:8000"
workers = 4
worker_class = "uvicorn.workers.UvicornWorker"
worker_connections = 1000
max_requests = 1000
max_requests_jitter = 100
timeout = 30
keepalive = 2
preload_app = True
EOF
```

2. **Create systemd service**
```bash
sudo cat > /etc/systemd/system/scrumflow.service << EOF
[Unit]
Description=ScrumFlow Backend
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/opt/scrumflow
Environment=PATH=/opt/scrumflow/venv/bin
ExecStart=/opt/scrumflow/venv/bin/gunicorn -c gunicorn.conf.py app.main:app
Restart=always

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl enable scrumflow
sudo systemctl start scrumflow
```

### Nginx Configuration

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/ssl/cert.pem;
    ssl_certificate_key /path/to/ssl/private.key;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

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

### Docker Deployment

1. **Create Dockerfile**
```dockerfile
FROM python:3.9-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    libpymysql-dev \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application
COPY . .

# Create non-root user
RUN useradd --create-home --shell /bin/bash app
RUN chown -R app:app /app
USER app

# Expose port
EXPOSE 8000

# Start application
CMD ["gunicorn", "-c", "gunicorn.conf.py", "app.main:app"]
```

2. **Docker Compose**
```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=mysql+pymysql://scrumflow:password@mysql:3306/scrumflow
      - SECRET_KEY=your-secret-key
    depends_on:
      - mysql
      - redis
    volumes:
      - ./uploads:/app/uploads

  mysql:
    image: mysql:8.0
    environment:
      - MYSQL_ROOT_PASSWORD=rootpassword
      - MYSQL_DATABASE=scrumflow
      - MYSQL_USER=scrumflow
      - MYSQL_PASSWORD=password
    volumes:
      - mysql_data:/var/lib/mysql
    ports:
      - "3306:3306"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/ssl/certs
    depends_on:
      - backend

volumes:
  mysql_data:
  redis_data:
```

### Monitoring and Logging

1. **Log Configuration**
```python
# Add to app/main.py
import logging
from logging.handlers import RotatingFileHandler

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        RotatingFileHandler('/var/log/scrumflow/app.log', maxBytes=10485760, backupCount=5),
        logging.StreamHandler()
    ]
)
```

2. **Health Check Endpoint**
```python
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "version": "2.0.0"
    }
```

### Security Hardening

1. **Firewall Configuration**
```bash
# Allow only necessary ports
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

2. **Fail2Ban Setup**
```bash
sudo apt-get install fail2ban
sudo systemctl enable fail2ban
```

3. **SSL Certificate**
```bash
# Use Let's Encrypt
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

### Performance Optimization

1. **Database Optimization**
```sql
-- Add indexes for frequently queried columns
CREATE INDEX idx_tasks_project_id ON task(project_id);
CREATE INDEX idx_tasks_assignee_id ON task(assignee_id);
CREATE INDEX idx_tasks_status ON task(status);
CREATE INDEX idx_notifications_user_id ON notification(user_id);
CREATE INDEX idx_time_logs_task_id ON time_log(task_id);
```

2. **Connection Pooling**
```python
# Update database.py
from sqlalchemy.pool import QueuePool

engine = create_engine(
    DATABASE_URL,
    poolclass=QueuePool,
    pool_size=20,
    max_overflow=30,
    pool_pre_ping=True,
    pool_recycle=3600
)
```

### Backup Strategy

1. **Database Backup Script**
```bash
#!/bin/bash
# backup.sh
DATE=$(date +%Y%m%d_%H%M%S)
mysqldump -u scrumflow -p scrumflow > /backups/scrumflow_$DATE.sql
find /backups -name "scrumflow_*.sql" -mtime +7 -delete
```

2. **Cron Job**
```bash
# Add to crontab
0 2 * * * /opt/scrumflow/backup.sh
```

### Troubleshooting

1. **Check Service Status**
```bash
sudo systemctl status scrumflow
sudo journalctl -u scrumflow -f
```

2. **Database Connection Issues**
```bash
# Test connection
mysql -u scrumflow -p scrumflow
```

3. **WebSocket Issues**
```bash
# Check Nginx logs
sudo tail -f /var/log/nginx/error.log
```

### Updates and Maintenance

1. **Application Updates**
```bash
cd /opt/scrumflow
git pull origin main
source venv/bin/activate
pip install -r backend/requirements.txt
sudo systemctl restart scrumflow
```

2. **Database Migrations**
```bash
cd backend
alembic upgrade head
```

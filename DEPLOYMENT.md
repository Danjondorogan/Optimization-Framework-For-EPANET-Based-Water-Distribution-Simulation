# Deployment Guide

This guide provides instructions for deploying the Water Network Optimizer application in various environments.

## Table of Contents
1. [Local Development](#local-development)
2. [Docker Deployment](#docker-deployment)
3. [Cloud Deployment](#cloud-deployment)
4. [Production Considerations](#production-considerations)

## Local Development

### Prerequisites
- Python 3.9+
- Node.js 18+
- npm or yarn

### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## Docker Deployment

### Quick Start with Docker Compose

1. **Build and start services**:
```bash
docker-compose up -d --build
```

2. **Access the application**:
- Frontend: http://localhost
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

3. **View logs**:
```bash
docker-compose logs -f
```

4. **Stop services**:
```bash
docker-compose down
```

### Individual Docker Builds

**Backend**:
```bash
cd backend
docker build -t water-optimizer-backend .
docker run -p 8000:8000 water-optimizer-backend
```

**Frontend**:
```bash
cd frontend
docker build -t water-optimizer-frontend .
docker run -p 80:80 water-optimizer-frontend
```

## Cloud Deployment

### AWS Deployment

#### Using AWS ECS (Elastic Container Service)

1. **Push images to ECR**:
```bash
# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

# Tag and push backend
docker tag water-optimizer-backend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/water-optimizer-backend:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/water-optimizer-backend:latest

# Tag and push frontend
docker tag water-optimizer-frontend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/water-optimizer-frontend:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/water-optimizer-frontend:latest
```

2. **Create ECS Task Definition**:
```json
{
  "family": "water-optimizer",
  "containerDefinitions": [
    {
      "name": "backend",
      "image": "<ecr-image-uri>",
      "memory": 2048,
      "cpu": 1024,
      "portMappings": [
        {
          "containerPort": 8000,
          "protocol": "tcp"
        }
      ]
    },
    {
      "name": "frontend",
      "image": "<ecr-image-uri>",
      "memory": 512,
      "cpu": 256,
      "portMappings": [
        {
          "containerPort": 80,
          "protocol": "tcp"
        }
      ]
    }
  ]
}
```

3. **Create ECS Service** with Application Load Balancer

### Google Cloud Platform

#### Using Google Cloud Run

1. **Build and push to Google Container Registry**:
```bash
# Backend
gcloud builds submit --tag gcr.io/PROJECT-ID/water-optimizer-backend ./backend

# Frontend
gcloud builds submit --tag gcr.io/PROJECT-ID/water-optimizer-frontend ./frontend
```

2. **Deploy to Cloud Run**:
```bash
# Backend
gcloud run deploy water-optimizer-backend \
  --image gcr.io/PROJECT-ID/water-optimizer-backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 2Gi

# Frontend
gcloud run deploy water-optimizer-frontend \
  --image gcr.io/PROJECT-ID/water-optimizer-frontend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### Azure Deployment

#### Using Azure Container Instances

```bash
# Create resource group
az group create --name water-optimizer --location eastus

# Deploy backend
az container create \
  --resource-group water-optimizer \
  --name backend \
  --image <acr-url>/water-optimizer-backend:latest \
  --ports 8000 \
  --cpu 2 \
  --memory 4

# Deploy frontend
az container create \
  --resource-group water-optimizer \
  --name frontend \
  --image <acr-url>/water-optimizer-frontend:latest \
  --ports 80 \
  --cpu 1 \
  --memory 2
```

### DigitalOcean App Platform

1. **Create `app.yaml`**:
```yaml
name: water-network-optimizer
services:
  - name: backend
    github:
      repo: your-username/water-network-optimizer
      branch: main
      deploy_on_push: true
    dockerfile_path: backend/Dockerfile
    http_port: 8000
    instance_count: 2
    instance_size_slug: professional-s

  - name: frontend
    github:
      repo: your-username/water-network-optimizer
      branch: main
      deploy_on_push: true
    dockerfile_path: frontend/Dockerfile
    http_port: 80
    instance_count: 2
    instance_size_slug: professional-xs
```

2. **Deploy**:
```bash
doctl apps create --spec app.yaml
```

## Production Considerations

### Environment Variables

**Backend** (.env):
```env
# API Configuration
API_HOST=0.0.0.0
API_PORT=8000

# CORS
CORS_ORIGINS=https://yourdomain.com

# Storage
UPLOAD_DIR=/app/uploads
MAX_UPLOAD_SIZE=50MB

# Security
SECRET_KEY=your-secret-key-here
API_KEY_REQUIRED=true

# Performance
WORKERS=4
MAX_CONCURRENT_TASKS=10

# Logging
LOG_LEVEL=INFO
LOG_FILE=/app/logs/app.log
```

**Frontend** (.env.production):
```env
VITE_API_URL=https://api.yourdomain.com
```

### Security Checklist

- [ ] Enable HTTPS/TLS certificates
- [ ] Implement API authentication (API keys, OAuth)
- [ ] Configure CORS properly
- [ ] Set up rate limiting
- [ ] Enable security headers
- [ ] Implement file upload validation
- [ ] Set up monitoring and logging
- [ ] Configure backup strategy
- [ ] Implement database (instead of in-memory storage)
- [ ] Set up secrets management

### Performance Optimization

#### Backend
1. **Use Redis for caching and task queue**:
```python
# Install: pip install redis
import redis
cache = redis.Redis(host='localhost', port=6379, db=0)
```

2. **Implement database for persistence**:
```python
# Install: pip install sqlalchemy psycopg2-binary
from sqlalchemy import create_engine
engine = create_engine('postgresql://user:password@localhost/waternetworks')
```

3. **Configure workers**:
```bash
# Production: Use multiple workers
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker
```

#### Frontend
1. **Enable CDN for static assets**
2. **Implement service worker for offline capability**
3. **Optimize bundle size**:
```bash
npm run build -- --mode production
```

### Monitoring and Logging

#### Backend Monitoring
```python
# Add to main.py
import logging
from logging.handlers import RotatingFileHandler

handler = RotatingFileHandler('app.log', maxBytes=10000000, backupCount=5)
logger = logging.getLogger()
logger.addHandler(handler)
```

#### Health Checks
```python
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "version": "1.0.0",
        "timestamp": datetime.now().isoformat()
    }
```

### Backup Strategy

1. **Database Backups** (if using PostgreSQL):
```bash
# Daily backup
0 2 * * * pg_dump waternetworks > /backups/water-optimizer-$(date +\%Y\%m\%d).sql
```

2. **File Storage Backups**:
```bash
# Sync to S3
aws s3 sync /app/uploads s3://your-bucket/uploads --delete
```

### Scaling

#### Horizontal Scaling
- Use load balancer (e.g., AWS ALB, Nginx)
- Deploy multiple backend instances
- Use Redis for shared state
- Implement message queue for long-running tasks

#### Vertical Scaling
- Increase container resources
- Optimize algorithm parameters
- Implement caching strategy

## Troubleshooting

### Common Issues

**Issue**: Backend crashes during large optimization
**Solution**: Increase container memory, reduce population size or step size

**Issue**: Frontend cannot connect to API
**Solution**: Check CORS configuration, verify network connectivity

**Issue**: Slow optimization performance
**Solution**: Use Genetic Algorithm instead of Brute Force, increase workers

### Logs Location
- Backend: `/app/logs/app.log` (in container)
- Frontend: Browser console
- Docker: `docker-compose logs -f [service-name]`

## Support

For deployment issues, please:
1. Check logs first
2. Review configuration
3. Consult documentation
4. Open an issue on GitHub

## Updates

To update the application:
```bash
# Pull latest changes
git pull origin main

# Rebuild containers
docker-compose down
docker-compose up -d --build
```

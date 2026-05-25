# SENTRIYA - Deployment Guide

This guide describes the steps required to deploy the **SENTRIYA** backend, database, and admin/police/NGO portals to production environments.

---

## Technical Stack Overview

* **Backend:** Node.js, Express, TypeScript, Socket.io
* **Database:** PostgreSQL (with PostGIS for location intelligence / heatmaps)
* **ORM:** Prisma ORM
* **Caching & PubSub:** Redis (for scaling real-time socket events across nodes)
* **Reverse Proxy:** Nginx (for SSL termination and WebSocket headers)
* **Cloud Infrastructure:** AWS (Elastic Beanstalk / ECS / EKS) or Azure

---

## 1. Local Environment Setup

### Prerequisites
* Node.js v18+ installed
* PostgreSQL database service running locally or in Docker

### Step 1: Clone and Configuration
1. Create a `.env` file in the `backend/` directory:
   ```env
   PORT=5000
   DATABASE_URL="postgresql://postgres:password@localhost:5432/sentriya?schema=public"
   JWT_SECRET="super-secure-jwt-signing-secret-key-nsk-groups"
   NODE_ENV="development"
   TWILIO_ACCOUNT_SID="ACxxxx"
   TWILIO_AUTH_TOKEN="xxxx"
   TWILIO_PHONE_NUMBER="+123456"
   FIREBASE_SERVICE_ACCOUNT_JSON="{\"type\":\"service_account\"...}"
   ```

### Step 2: Database Migration & Seed
1. Install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Run database migrations:
   ```bash
   npx prisma migrate dev --name init
   ```
3. Run the database seed script to insert default admin, police users, and danger zone risk indices:
   ```bash
   npx prisma db seed
   ```

### Step 3: Run Server
```bash
npm run dev
```
The Express application starts on port `5000`, and the Socket.io WebSocket server is ready to receive tracking packets.

---

## 2. Dockerizing the Services

### Backend Dockerfile (`backend/Dockerfile`)
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /usr/src/app
COPY package*.json ./
COPY prisma ./prisma/
RUN npm install
COPY . .
RUN npm run build
RUN npx prisma generate

FROM node:18-alpine
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install --only=production
COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/prisma ./prisma
COPY --from=builder /usr/src/app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /usr/src/app/node_modules/@prisma ./node_modules/@prisma

EXPOSE 5000
CMD ["node", "dist/app.js"]
```

### Docker Compose Configuration (`docker-compose.yml`)
```yaml
version: '3.8'

services:
  database:
    image: postgis/postgis:15-3.3-alpine
    container_name: sentriya_db
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: sentriya
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    container_name: sentriya_redis
    ports:
      - "6379:6379"

  backend:
    build: ./backend
    container_name: sentriya_backend
    ports:
      - "5000:5000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@database:5432/sentriya?schema=public
      - JWT_SECRET=super-secure-jwt-signing-secret-key-nsk-groups
      - REDIS_URL=redis://redis:6379
      - NODE_ENV=production
    depends_on:
      - database
      - redis

volumes:
  pgdata:
```

---

## 3. Kubernetes Deployment (EKS / GKE)

For high-availability scaling, deploy the backend nodes using a Deployment controller backed by a Horizontal Pod Autoscaler (HPA) and an Ingress with sticky sessions enabled for Socket.io.

### Sample Deployment File (`k8s/backend-deployment.yaml`)
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: sentriya-backend
  namespace: sentriya
spec:
  replicas: 3
  selector:
    matchLabels:
      app: backend
  template:
    metadata:
      labels:
        app: backend
    spec:
      containers:
      - name: backend
        image: nskgroups/sentriya-backend:latest
        ports:
        - containerPort: 5000
        envFrom:
        - configMapRef:
            name: backend-config
        - secretRef:
            name: backend-secret
        resources:
          limits:
            cpu: "1"
            memory: 1Gi
          requests:
            cpu: 500m
            memory: 512Mi
---
apiVersion: v1
kind: Service
metadata:
  name: backend-service
  namespace: sentriya
  annotations:
    alb.ingress.kubernetes.io/target-type: ip
spec:
  ports:
  - port: 5000
    targetPort: 5000
  selector:
    app: backend
```

> [!IMPORTANT]
> **Sticky Sessions & Redis Adapter:** When clustering Socket.io over multiple pods in Kubernetes, you must configure the `@socket.io/redis-adapter` in `app.ts` so that socket events are correctly synchronized between different container runtimes.


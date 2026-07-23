# Multi-Stage Dockerfile for Single Combined URL Deployment (Port 5000)
# Stage 1: Build Frontend UI Assets
FROM node:20-alpine AS frontend-builder
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Stage 2: Combined Production Server (Serves UI + API on single URL)
FROM node:20-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm install
COPY backend/ ./
RUN npm run build
COPY --from=frontend-builder /frontend/dist ./frontend/dist

EXPOSE 5000

ENV PORT=5000

CMD ["npm", "start"]

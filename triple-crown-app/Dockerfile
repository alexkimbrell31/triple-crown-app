# Frontend Build Stage
FROM node:20-alpine AS frontend-build

WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# Backend Build Stage
FROM node:20-alpine AS backend-build

WORKDIR /app/server

COPY server/package*.json ./
RUN npm ci

COPY server/ ./
RUN npm run build

# Production Frontend Image
FROM node:20-alpine AS frontend-prod

WORKDIR /app/frontend

COPY --from=frontend-build /app/frontend/package*.json ./
COPY --from=frontend-build /app/frontend/node_modules ./node_modules
COPY --from=frontend-build /app/frontend/.next ./.next
COPY --from=frontend-build /app/frontend/public ./public

EXPOSE 3000

CMD ["npm", "start"]

# Production Backend Image
FROM node:20-alpine AS backend-prod

WORKDIR /app/server

COPY --from=backend-build /app/server/package*.json ./
COPY --from=backend-build /app/server/node_modules ./node_modules
COPY --from=backend-build /app/server/dist ./dist

# Create data directory for SQLite
RUN mkdir -p /app/data

EXPOSE 3001

CMD ["npm", "start"]

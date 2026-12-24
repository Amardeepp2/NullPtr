# ==========================================
# Multi-stage Dockerfile for Null Pointer Backend
# ==========================================
FROM node:20-alpine AS builder

WORKDIR /app

# Copy root & workspace package manifests
COPY package.json package-lock.json* ./
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/
RUN npm ci

# Copy backend source, prisma, and seed content
COPY backend/ ./backend/
COPY data/ ./data/
WORKDIR /app/backend

# Generate Prisma Client & Build
RUN npx prisma generate
RUN npm run build

# ─── Production Runner ───
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 appuser

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/backend/package.json ./backend/package.json
COPY --from=builder /app/backend/node_modules ./backend/node_modules
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/prisma ./backend/prisma

USER appuser

EXPOSE 4000

CMD ["node", "backend/dist/server.js"]


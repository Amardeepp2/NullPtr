# ==========================================
# Multi-stage Dockerfile for Null Pointer Backend
# ==========================================
FROM node:22-alpine AS builder

WORKDIR /app
RUN apk add --no-cache openssl

# Copy root & workspace package manifests + Prisma schema (needed for postinstall)
COPY package.json package-lock.json* ./
COPY backend/package.json ./backend/
COPY backend/prisma ./backend/prisma
COPY frontend/package.json ./frontend/
RUN npm ci && mkdir -p /app/backend/node_modules

# Copy backend source and seed content
COPY backend/ ./backend/
COPY data/ ./data/
WORKDIR /app/backend

# Generate Prisma Client & Build
RUN npx prisma generate
RUN npm run build

# ─── Production Runner ───
FROM node:22-alpine AS runner

WORKDIR /app
RUN apk add --no-cache openssl

ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 appuser

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/backend/package.json ./backend/package.json
COPY --from=builder /app/backend/node_modules ./backend/node_modules
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/prisma ./backend/prisma
COPY --from=builder /app/data ./data

# Ensure runtime writable directories exist for non-root user (multer tmp & local uploads)
RUN mkdir -p /app/tmp /app/uploads && chown -R appuser:nodejs /app/tmp /app/uploads

USER appuser

EXPOSE 4000

CMD ["node", "backend/dist/server.js"]


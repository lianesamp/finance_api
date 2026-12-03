# ───────────────────────────────────────────────
# Multi-stage Dockerfile for the Finance API
#
# Laravel equivalent: imagine having separate
# "composer install" and "artisan serve" stages.
#
# Stage 1 (build): install ALL deps + compile TS → JS
# Stage 2 (prod):  copy only the compiled JS + prod deps
# Result: a smaller, faster, more secure image.
# ───────────────────────────────────────────────

# ── Stage 1: Build ──────────────────────────────
FROM node:22-alpine AS build

WORKDIR /app

# Copy package files first (Docker caches this layer
# so npm install only re-runs when dependencies change)
COPY package*.json ./

RUN npm ci

# Copy source code and Prisma schema
COPY . .

# Generate the Prisma client (needs the schema)
RUN npx prisma generate

# Compile TypeScript → JavaScript in dist/
RUN npm run build

# ── Stage 2: Production ────────────────────────
FROM node:22-alpine AS production

WORKDIR /app

# Copy package files and install prod-only deps
COPY package*.json ./
RUN npm ci --omit=dev

# Copy the Prisma schema (needed at runtime for migrations)
COPY prisma ./prisma

# Generate Prisma client in the prod image
RUN npx prisma generate

# Copy the compiled app from the build stage
COPY --from=build /app/dist ./dist

# Non-root user for security (like running Laravel as www-data)
USER node

EXPOSE 3000

# Start the compiled JS directly (not nest start)
CMD ["node", "dist/main.js"]

# ============================================
# OpsGuardian - Production Dockerfile
# ============================================
# Multi-stage build for optimized image size

# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies - ignore scripts to skip redis-memory-server compilation
RUN npm install --ignore-scripts

# Copy source code
COPY . .

# Generate Motia types and build
RUN npm run generate-types && npm run build

# Stage 2: Production
FROM node:20-alpine AS production

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies only - ignore scripts to skip redis-memory-server
RUN npm install --production --ignore-scripts && \
    npm cache clean --force

# Copy built artifacts from builder
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist
COPY --from=builder --chown=nodejs:nodejs /app/types.d.ts ./types.d.ts
COPY --from=builder --chown=nodejs:nodejs /app/motia.config.ts ./motia.config.ts

# Copy steps directory (Motia discovers steps at runtime)
COPY --chown=nodejs:nodejs steps ./steps

# Switch to non-root user
USER nodejs

# Expose Motia default port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:8080/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start Motia in production mode
CMD ["npm", "start"]


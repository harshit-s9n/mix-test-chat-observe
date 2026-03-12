FROM node:18-alpine AS builder

WORKDIR /app

COPY packages/ ./packages/
RUN cd /app/packages/feature-bus && npm install --omit=dev 2>/dev/null || true

WORKDIR /app/services/authentication-authorization_Upgraded_FB

COPY services/authentication-authorization_Upgraded_FB/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY services/authentication-authorization_Upgraded_FB/src ./src
COPY services/authentication-authorization_Upgraded_FB/tsconfig.json ./

RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

COPY packages/ ./packages/
RUN cd /app/packages/feature-bus && npm install --omit=dev 2>/dev/null || true

WORKDIR /app/services/authentication-authorization_Upgraded_FB

COPY services/authentication-authorization_Upgraded_FB/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --only=production; else npm install --only=production; fi

COPY --from=builder /app/services/authentication-authorization_Upgraded_FB/dist ./dist

RUN addgroup -g 1001 -S nodejs && \
    adduser -S appuser -u 1001 && \
    chown -R appuser:nodejs /app

USER appuser

EXPOSE 3101

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3101/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1))"

CMD ["node", "dist/main.js"]

FROM node:18-alpine AS builder

WORKDIR /app

COPY packages/ ./packages/
RUN cd /app/packages/feature-bus && npm install --omit=dev 2>/dev/null || true

WORKDIR /app/services/activity-logging-service_Upgraded_FB

COPY services/activity-logging-service_Upgraded_FB/package*.json ./
COPY services/activity-logging-service_Upgraded_FB/prisma ./prisma/
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

RUN npx prisma generate

COPY services/activity-logging-service_Upgraded_FB/src ./src
COPY services/activity-logging-service_Upgraded_FB/tsconfig.json ./

RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

COPY packages/ ./packages/
RUN cd /app/packages/feature-bus && npm install --omit=dev 2>/dev/null || true

WORKDIR /app/services/activity-logging-service_Upgraded_FB

COPY services/activity-logging-service_Upgraded_FB/package*.json ./
COPY services/activity-logging-service_Upgraded_FB/prisma ./prisma/
RUN if [ -f package-lock.json ]; then npm ci --only=production; else npm install --only=production; fi

RUN npx prisma generate

COPY --from=builder /app/services/activity-logging-service_Upgraded_FB/dist ./dist

RUN addgroup -g 1001 -S nodejs && \
    adduser -S appuser -u 1001 && \
    chown -R appuser:nodejs /app

USER appuser

EXPOSE 3100

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3100/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1))"

CMD ["sh", "-c", "npx prisma db push --skip-generate --accept-data-loss 2>&1 || true && npx prisma db seed 2>&1 || true && exec node dist/main.js"]

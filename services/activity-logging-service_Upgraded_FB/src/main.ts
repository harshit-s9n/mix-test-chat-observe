/**
 * Activity Logging & Audit Service - Main Entry Point
 *
 * This service:
 * 1. Provides REST API for activity logging and querying
 * 2. Subscribes to ALL events from Feature Bus to log them automatically
 * 3. Publishes audit events when activities are logged
 * 4. Detects and alerts on high-risk activities
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { initializeFeatureBus, disconnectFeatureBus, subscribeToEvent } from './lib/featureBus';
import { ActivityLogger } from './lib/activityLogger';
import { mapEventToActivityType, SUBSCRIBED_EVENTS } from './events';
import activityLogsRouter from './routes/activityLogs';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet()); // Security headers
app.use(cors()); // CORS support
app.use(express.json()); // JSON body parser
app.use(express.urlencoded({ extended: true })); // URL-encoded body parser

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[HTTP] ${req.method} ${req.path} ${res.statusCode} - ${duration}ms`);
  });
  next();
});

// Health check endpoint
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'activity-logging',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Metrics endpoint (Prometheus compatible)
app.get('/api/v1/metrics', (req, res) => {
  // TODO: Implement Prometheus metrics
  res.status(200).send('# Activity Logging Service Metrics\n');
});

// API routes
app.use('/api/v1/activity-logs', activityLogsRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    path: req.path,
  });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

/**
 * Setup Feature Bus event subscriptions
 *
 * CRITICAL: This subscribes to ALL events (*) from other services
 * to automatically log them as activities
 */
async function setupEventSubscriptions() {
  console.log('[Feature Bus] Setting up event subscriptions...');

  // Universal subscription - capture ALL events from other services
  await subscribeToEvent(SUBSCRIBED_EVENTS.ALL_EVENTS, async (payload, metadata) => {
    try {
      // Don't log our own events to avoid infinite loops
      if (metadata?.sourceService === 'activity-logging') {
        return;
      }

      const eventType = metadata?.eventType || 'UNKNOWN_EVENT';
      const activityType = mapEventToActivityType(eventType);

      // Extract actor information from event metadata or payload
      const actorId = metadata?.userId || payload?.userId || null;
      const externalActorId = metadata?.clientId || payload?.clientId || null;
      const contextId = metadata?.projectId || metadata?.caseId || payload?.projectId || payload?.caseId || null;

      // Determine actor type
      let actorType: 'internal' | 'external' = 'internal';
      if (externalActorId || metadata?.actorType === 'external' || payload?.actorType === 'external') {
        actorType = 'external';
      }

      // Create description from event
      const description = `Event: ${eventType}${payload?.action ? ` - ${payload.action}` : ''}`;

      // Log the event as an activity
      await ActivityLogger.logActivity({
        actorId: actorType === 'internal' ? actorId : null,
        externalActorId: actorType === 'external' ? externalActorId : null,
        actorType,
        contextId,
        activityType,
        description,
        metadata: {
          eventType,
          eventId: metadata?.eventId,
          sourceService: metadata?.sourceService,
          timestamp: metadata?.timestamp,
          payload,
        },
        ipAddress: metadata?.ipAddress || payload?.ipAddress,
        userAgent: metadata?.userAgent || payload?.userAgent,
      });

      console.log(`[Feature Bus] Logged event: ${eventType} as ${activityType}`);
    } catch (error) {
      console.error('[Feature Bus] Error processing event:', error);
    }
  });

  console.log('[Feature Bus] Subscribed to all events (*)');

  // Optional: Subscribe to specific high-priority events for specialized handling
  // (These are already captured by the * subscription above, but we can add
  // specific handlers for additional processing)

  // Authentication events - might want to track failed login patterns
  await subscribeToEvent(SUBSCRIBED_EVENTS.AUTH_LOGIN_FAILED, async (payload, metadata) => {
    try {
      const actorId = metadata?.userId || payload?.userId;
      if (actorId) {
        // Check if this user has excessive failed login attempts
        const exceeded = await ActivityLogger.checkActivityThreshold(
          actorId,
          'internal',
          5, // 5 attempts
          15 * 60 * 1000 // 15 minutes
        );

        if (exceeded) {
          console.warn(`[Security] Excessive failed login attempts for actor ${actorId}`);
          // This will be handled by the activity logger's high-risk detection
        }
      }
    } catch (error) {
      console.error('[Feature Bus] Error handling failed login:', error);
    }
  });

  console.log('[Feature Bus] Event subscriptions configured successfully');
}

/**
 * Start the server
 */
async function startServer() {
  try {
    console.log('===========================================');
    console.log('Activity Logging & Audit Service');
    console.log('===========================================');

    // Initialize Feature Bus
    console.log('[Init] Initializing Feature Bus connection...');
    try {
      await initializeFeatureBus();
      await setupEventSubscriptions();
      console.log('[Init] Feature Bus initialized successfully');
    } catch (error) {
      console.warn('[Init] Feature Bus initialization failed, continuing without event integration:', error);
    }

    // Start HTTP server
    app.listen(PORT, () => {
      console.log(`[Init] Server listening on port ${PORT}`);
      console.log(`[Init] Health check: http://localhost:${PORT}/api/v1/health`);
      console.log(`[Init] API base URL: http://localhost:${PORT}/api/v1/activity-logs`);
      console.log('===========================================');
      console.log('[Init] Service is ready to receive requests');
    });
  } catch (error) {
    console.error('[Init] Failed to start server:', error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown handler
 */
async function gracefulShutdown(signal: string) {
  console.log(`\n[Shutdown] Received ${signal}, starting graceful shutdown...`);

  try {
    // Stop accepting new requests
    console.log('[Shutdown] Stopping HTTP server...');
    // Note: In production, you'd want to close the server properly

    // Disconnect from Feature Bus
    console.log('[Shutdown] Disconnecting from Feature Bus...');
    await disconnectFeatureBus();

    console.log('[Shutdown] Shutdown complete');
    process.exit(0);
  } catch (error) {
    console.error('[Shutdown] Error during shutdown:', error);
    process.exit(1);
  }
}

// Register shutdown handlers
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start the server
startServer();

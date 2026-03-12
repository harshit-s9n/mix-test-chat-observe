import { FeatureBusClient } from '@sekondbrainailabs/feature-bus';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Feature Bus client for Activity Logging & Audit Service
 *
 * This service:
 * - Subscribes to ALL events (*) from other services to log them
 * - Publishes audit events when activities are logged
 * - Publishes security alerts for high-risk activities
 */
export const featureBusClient = new FeatureBusClient({
  clientId: 'activity-logging',
  serverUrl: process.env.FEATURE_BUS_URL || 'http://localhost:4000',
  reconnect: true,
  reconnectInterval: 5000,
  debug: process.env.NODE_ENV === 'development',
});

/**
 * Initialize Feature Bus connection
 */
export async function initializeFeatureBus(): Promise<void> {
  try {
    await featureBusClient.connect();
    console.log('[Feature Bus] Activity Logging Service connected successfully');
  } catch (error) {
    console.error('[Feature Bus] Connection failed:', error);
    // Don't throw - allow service to start without Feature Bus
    // It will operate in degraded mode (no event publishing/subscribing)
  }
}

/**
 * Gracefully disconnect from Feature Bus
 */
export async function disconnectFeatureBus(): Promise<void> {
  try {
    await featureBusClient.disconnect();
    console.log('[Feature Bus] Disconnected successfully');
  } catch (error) {
    console.error('[Feature Bus] Disconnect failed:', error);
  }
}

/**
 * Publish an event to Feature Bus
 *
 * @param eventType - Type of event (e.g., "audit.activity_logged")
 * @param payload - Event payload
 * @param metadata - Additional metadata
 */
export async function publishEvent(
  eventType: string,
  payload: any,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    await featureBusClient.publish(eventType, {
      metadata: {
        eventId: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        sourceService: 'activity-logging',
        ...metadata,
      },
      payload,
    });
  } catch (error) {
    console.error(`[Feature Bus] Failed to publish event ${eventType}:`, error);
    // Don't throw - event publishing failures should not break the service
  }
}

/**
 * Subscribe to events from Feature Bus
 *
 * @param eventPattern - Event pattern to subscribe to (supports wildcards)
 * @param handler - Handler function for the event
 */
export async function subscribeToEvent(
  eventPattern: string,
  handler: (payload: any, metadata: any) => Promise<void>
): Promise<void> {
  try {
    await featureBusClient.subscribe(eventPattern, async (event) => {
      try {
        await handler(event.payload, event.metadata);
      } catch (error) {
        console.error(`[Feature Bus] Error handling event ${eventPattern}:`, error);
        // Don't throw - handler errors should not break the subscription
      }
    });
    console.log(`[Feature Bus] Subscribed to: ${eventPattern}`);
  } catch (error) {
    console.error(`[Feature Bus] Failed to subscribe to ${eventPattern}:`, error);
  }
}

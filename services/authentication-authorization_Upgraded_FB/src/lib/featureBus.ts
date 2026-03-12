import { FeatureBusClient } from '@sekondbrainailabs/feature-bus';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Feature Bus client for Authentication & Authorization Service
 * Publishes authentication/authorization events to the event bus
 */
export const featureBusClient = new FeatureBusClient({
  clientId: 'authentication-authorization',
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
    console.log('[Feature Bus] Connected successfully');
  } catch (error) {
    console.error('[Feature Bus] Connection failed:', error);
    throw error;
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

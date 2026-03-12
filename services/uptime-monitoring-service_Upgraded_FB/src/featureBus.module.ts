import { FeatureBus } from '@sekondbrainailabs/feature-bus';

const clientId = 'uptime-monitoring-service';

export const bus = new FeatureBus({
  type: process.env.FEATURE_BUS_TYPE || 'redis',
  url: process.env.REDIS_URL,
  clientId
});

export async function register(): Promise<void> {
  await bus.connect();

  // This service publishes:
  // - perform_checks
  // - send_monitor_notification
  
  // This service subscribes to no events
}

export default bus;
import { FeatureBus } from '@sekondbrainailabs/feature-bus';

const clientId = 'authentication-authorization';

export const bus = new FeatureBus({
  type: process.env.FEATURE_BUS_TYPE || 'redis',
  url: process.env.REDIS_URL,
  clientId
});

export async function register(): Promise<void> {
  await bus.connect();
  console.log(`[${clientId}] Connected to Feature Bus`);

  // Subscribe to workspace.user_removed
  await bus.subscribe('workspace.user_removed', async (payload, metadata) => {
    try {
      console.log(`[${clientId}] Handling workspace.user_removed`, payload);
      // Handler: handleWorkspaceUserRemoved
      // Implementation would go here
    } catch (err) {
      console.error(`[${clientId}] Error handling workspace.user_removed`, err);
    }
  });

  // Subscribe to workspace.role_changed
  await bus.subscribe('workspace.role_changed', async (payload, metadata) => {
    try {
      console.log(`[${clientId}] Handling workspace.role_changed`, payload);
      // Handler: handleWorkspaceRoleChanged
      // Implementation would go here
    } catch (err) {
      console.error(`[${clientId}] Error handling workspace.role_changed`, err);
    }
  });

  // Subscribe to user.deactivated
  await bus.subscribe('user.deactivated', async (payload, metadata) => {
    try {
      console.log(`[${clientId}] Handling user.deactivated`, payload);
      // Handler: handleUserDeactivated
      // Implementation would go here
    } catch (err) {
      console.error(`[${clientId}] Error handling user.deactivated`, err);
    }
  });

  console.log(`[${clientId}] Event subscriptions registered`);
}

// Published events (these would be called from business logic):
// - user.login_success
// - user.login_failed
// - user.logout
// - user.password_reset_requested
// - user.password_reset_completed
// - user.password_changed
// - user.oauth_connected
// - user.oauth_disconnected
// - user.magic_link_generated
// - user.magic_link_used
// - session.created
// - session.destroyed
// - permission.checked
// - permission.granted
// - permission.revoked
// - workspace.authentication_required
// - workspace.user_authenticated

export default bus;
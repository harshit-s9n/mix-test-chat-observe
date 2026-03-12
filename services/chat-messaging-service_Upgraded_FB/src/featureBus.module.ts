import { FeatureBus } from '@sekondbrainailabs/feature-bus';

const clientId = 'chat-messaging-service';

export const bus = new FeatureBus({
  type: process.env.FEATURE_BUS_TYPE || 'redis',
  url: process.env.REDIS_URL,
  clientId
});

export async function register(): Promise<void> {
  await bus.connect();
  console.log(`[${clientId}] Connected to Feature Bus`);

  // Subscribed events
  await bus.subscribe('auth.user_logged_in', async (payload, metadata) => {
    try {
      console.log(`[${clientId}] Handling auth.user_logged_in`, payload);
      // Handle user login - set presence to online
    } catch (err) {
      console.error(`[${clientId}] Error handling auth.user_logged_in`, err);
    }
  });

  await bus.subscribe('auth.user_logged_out', async (payload, metadata) => {
    try {
      console.log(`[${clientId}] Handling auth.user_logged_out`, payload);
      // Handle user logout - set presence to offline
    } catch (err) {
      console.error(`[${clientId}] Error handling auth.user_logged_out`, err);
    }
  });

  await bus.subscribe('user.created', async (payload, metadata) => {
    try {
      console.log(`[${clientId}] Handling user.created`, payload);
      // Initialize chat preferences for new user
    } catch (err) {
      console.error(`[${clientId}] Error handling user.created`, err);
    }
  });

  await bus.subscribe('project.created', async (payload, metadata) => {
    try {
      console.log(`[${clientId}] Handling project.created`, payload);
      // Create project-specific channels (external/internal)
    } catch (err) {
      console.error(`[${clientId}] Error handling project.created`, err);
    }
  });

  await bus.subscribe('project.staff_assigned', async (payload, metadata) => {
    try {
      console.log(`[${clientId}] Handling project.staff_assigned`, payload);
      // Add staff to project channels when assigned
    } catch (err) {
      console.error(`[${clientId}] Error handling project.staff_assigned`, err);
    }
  });

  await bus.subscribe('notification.email_sent', async (payload, metadata) => {
    try {
      console.log(`[${clientId}] Handling notification.email_sent`, payload);
      // Track notification delivery status
    } catch (err) {
      console.error(`[${clientId}] Error handling notification.email_sent`, err);
    }
  });

  console.log(`[${clientId}] Event handlers registered`);
}

// Published events (these are called from business logic)
// publishes: chat.message_sent
// publishes: chat.message_edited
// publishes: chat.message_deleted
// publishes: chat.file_uploaded
// publishes: chat.voice_message_transcribed
// publishes: chat.channel_created
// publishes: chat.user_joined_channel
// publishes: chat.user_left_channel
// publishes: chat.presence_updated
// publishes: chat.conversation_summarized

export default bus;
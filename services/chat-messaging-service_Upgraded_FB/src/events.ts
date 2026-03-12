/**
 * Event type definitions for Chat & Messaging Service
 */

/**
 * Published Events
 */
export const CHAT_EVENTS = {
  // Message Events
  MESSAGE_SENT: 'chat.message_sent',
  MESSAGE_EDITED: 'chat.message_edited',
  MESSAGE_DELETED: 'chat.message_deleted',

  // File Events
  FILE_UPLOADED: 'chat.file_uploaded',
  VOICE_MESSAGE_TRANSCRIBED: 'chat.voice_message_transcribed',

  // Channel Events
  CHANNEL_CREATED: 'chat.channel_created',
  USER_JOINED_CHANNEL: 'chat.user_joined_channel',
  USER_LEFT_CHANNEL: 'chat.user_left_channel',

  // Presence Events
  PRESENCE_UPDATED: 'chat.presence_updated',

  // Analytics Events
  CONVERSATION_SUMMARIZED: 'chat.conversation_summarized',
} as const;

/**
 * Consumed Events (from other services)
 */
export const CONSUMED_EVENTS = {
  USER_LOGGED_IN: 'auth.user_logged_in',
  USER_LOGGED_OUT: 'auth.user_logged_out',
  USER_CREATED: 'user.created',
  PROJECT_CREATED: 'project.created',
  PROJECT_STAFF_ASSIGNED: 'project.staff_assigned',
  NOTIFICATION_SENT: 'notification.email_sent',
} as const;

export type ChatEventType = typeof CHAT_EVENTS[keyof typeof CHAT_EVENTS];
export type ConsumedEventType = typeof CONSUMED_EVENTS[keyof typeof CONSUMED_EVENTS];

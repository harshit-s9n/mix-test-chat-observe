/**
 * Activity Logging & Audit Service - Event Definitions
 *
 * This file defines all events that this service publishes and subscribes to
 * via the Feature Bus.
 */

/**
 * Events published by this service
 */
export const AUDIT_EVENTS = {
  ACTIVITY_LOGGED: 'audit.activity_logged',
  HIGH_RISK_ACTIVITY: 'audit.high_risk_activity',
  ANOMALY_DETECTED: 'audit.anomaly_detected',
  THRESHOLD_EXCEEDED: 'audit.threshold_exceeded',
} as const;

/**
 * Event patterns this service subscribes to
 */
export const SUBSCRIBED_EVENTS = {
  // Universal subscription - capture ALL events
  ALL_EVENTS: '*',

  // Authentication events
  AUTH_LOGIN_SUCCESS: 'auth.login_success',
  AUTH_LOGIN_FAILED: 'auth.login_failed',
  AUTH_LOGOUT: 'auth.logout',
  AUTH_PASSWORD_CHANGED: 'auth.password_changed',
  AUTH_TOKEN_REFRESHED: 'auth.token_refreshed',

  // Document events
  DOCUMENT_UPLOADED: 'document.uploaded',
  DOCUMENT_DOWNLOADED: 'document.downloaded',
  DOCUMENT_VIEWED: 'document.viewed',
  DOCUMENT_DELETED: 'document.deleted',
  DOCUMENT_SHARED: 'document.shared',

  // E-signature events
  SIGNATURE_REQUESTED: 'signature.requested',
  SIGNATURE_SIGNED: 'signature.signed',
  SIGNATURE_DECLINED: 'signature.declined',
  SIGNATURE_CANCELLED: 'signature.cancelled',

  // Task events
  TASK_CREATED: 'task.created',
  TASK_UPDATED: 'task.updated',
  TASK_COMPLETED: 'task.completed',
  TASK_DELETED: 'task.deleted',
  TASK_ASSIGNED: 'task.assigned',

  // Appointment/Calendar events
  APPOINTMENT_CREATED: 'appointment.created',
  APPOINTMENT_UPDATED: 'appointment.updated',
  APPOINTMENT_CANCELLED: 'appointment.cancelled',
  APPOINTMENT_COMPLETED: 'appointment.completed',

  // Notification events
  NOTIFICATION_SENT: 'notification.sent',
  NOTIFICATION_FAILED: 'notification.failed',

  // Payment events
  PAYMENT_PROCESSED: 'payment.processed',
  PAYMENT_FAILED: 'payment.failed',
  REFUND_ISSUED: 'refund.issued',

  // Chat/Messaging events
  MESSAGE_SENT: 'message.sent',
  MESSAGE_READ: 'message.read',
} as const;

/**
 * High-risk activity types that trigger security alerts
 */
export const HIGH_RISK_ACTIVITIES = [
  'AUTH_LOGIN_FAILED',
  'DOCUMENT_DELETED',
  'SIGNATURE_CANCELLED',
  'PAYMENT_FAILED',
  'UNAUTHORIZED_ACCESS_ATTEMPT',
  'DATA_EXPORT',
  'ADMIN_ACTION',
  'PERMISSION_ESCALATION',
] as const;

/**
 * Activity type thresholds for anomaly detection
 */
export const ACTIVITY_THRESHOLDS = {
  LOGIN_ATTEMPTS: {
    count: 5,
    window: 15 * 60 * 1000, // 15 minutes
    riskLevel: 'high' as const,
  },
  DOCUMENT_DOWNLOADS: {
    count: 100,
    window: 60 * 60 * 1000, // 1 hour
    riskLevel: 'medium' as const,
  },
  FAILED_API_REQUESTS: {
    count: 50,
    window: 10 * 60 * 1000, // 10 minutes
    riskLevel: 'medium' as const,
  },
} as const;

/**
 * Map Feature Bus event names to activity types
 *
 * @param eventType - The event type from Feature Bus
 * @returns Activity type string for logging
 */
export function mapEventToActivityType(eventType: string): string {
  // Convert dot notation to uppercase snake case
  // e.g., "auth.login_success" -> "AUTH_LOGIN_SUCCESS"
  return eventType.toUpperCase().replace(/\./g, '_');
}

/**
 * Determine if an activity type is high-risk
 *
 * @param activityType - The activity type to check
 * @returns True if the activity is high-risk
 */
export function isHighRiskActivity(activityType: string): boolean {
  const upperActivityType = activityType.toUpperCase();
  return HIGH_RISK_ACTIVITIES.some((risk) => upperActivityType.includes(risk));
}

/**
 * Calculate risk level for an activity
 *
 * @param activityType - The activity type
 * @param metadata - Additional context
 * @returns Risk level: low, medium, high, or critical
 */
export function calculateRiskLevel(
  activityType: string,
  metadata?: Record<string, any>
): 'low' | 'medium' | 'high' | 'critical' {
  if (isHighRiskActivity(activityType)) {
    // Check for critical indicators
    if (
      activityType.includes('ADMIN') ||
      activityType.includes('PERMISSION') ||
      metadata?.escalation
    ) {
      return 'critical';
    }
    return 'high';
  }

  // Check for repeated failures
  if (activityType.includes('FAILED') || activityType.includes('ERROR')) {
    return 'medium';
  }

  return 'low';
}

/**
 * Get risk reason for an activity
 *
 * @param activityType - The activity type
 * @param metadata - Additional context
 * @returns Human-readable risk reason
 */
export function getRiskReason(
  activityType: string,
  metadata?: Record<string, any>
): string {
  if (activityType.includes('LOGIN_FAILED')) {
    return 'Multiple failed login attempts detected';
  }
  if (activityType.includes('DELETED')) {
    return 'Sensitive data deletion activity';
  }
  if (activityType.includes('ADMIN')) {
    return 'Administrative action performed';
  }
  if (activityType.includes('PERMISSION')) {
    return 'Permission or access level change';
  }
  if (metadata?.escalation) {
    return 'Privilege escalation detected';
  }
  return 'Flagged as high-risk activity';
}

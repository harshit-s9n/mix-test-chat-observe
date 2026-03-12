import { featureBusClient } from './lib/featureBus';

/**
 * Event publishers for authentication & authorization events
 */

export async function publishLoginSuccess(payload: {
  userId: string;
  email: string;
  roleId: number;
  ipAddress: string;
  userAgent: string;
}): Promise<void> {
  await featureBusClient.publish('user.login.success', {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

export async function publishLoginFailed(payload: {
  email: string;
  reason: string;
  ipAddress: string;
  userAgent: string;
}): Promise<void> {
  await featureBusClient.publish('user.login.failed', {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

export async function publishLogout(payload: {
  userId: string;
  ipAddress: string;
  userAgent: string;
}): Promise<void> {
  await featureBusClient.publish('user.logout', {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

export async function publishPasswordResetRequested(payload: {
  userId: string;
  email: string;
  resetToken: string;
  expiresAt: string;
}): Promise<void> {
  await featureBusClient.publish('user.password.reset.requested', {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

export async function publishPasswordResetCompleted(payload: {
  userId: string;
  email: string;
}): Promise<void> {
  await featureBusClient.publish('user.password.reset.completed', {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

export async function publishPasswordChanged(payload: {
  userId: string;
}): Promise<void> {
  await featureBusClient.publish('user.password.changed', {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

export async function publishSessionCreated(payload: {
  sessionId: string;
  userId: string;
  userType: string;
  roleId: number;
}): Promise<void> {
  await featureBusClient.publish('session.created', {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

export async function publishSessionDestroyed(payload: {
  sessionId: string;
  userId: string;
  reason: string;
}): Promise<void> {
  await featureBusClient.publish('session.destroyed', {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

export async function publishPermissionChecked(payload: {
  userId: string;
  resource: string;
  action: string;
  granted: boolean;
}): Promise<void> {
  await featureBusClient.publish('permission.checked', {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

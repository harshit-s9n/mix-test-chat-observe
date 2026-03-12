import crypto from 'crypto';
import { Redis } from 'ioredis';

/**
 * Session Manager for Redis-based session storage
 * Extracted from case management backend
 */

let redisClient: Redis | null = null;

function generateSessionId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return crypto.randomBytes(16).toString('hex');
}

export function initializeRedis(): Redis {
  if (redisClient) {
    return redisClient;
  }

  const redisUrl = process.env.REDIS_URL;
  const redisHost = process.env.REDIS_HOST || 'localhost';
  const redisPort = parseInt(process.env.REDIS_PORT || '6379');
  const redisPassword = process.env.REDIS_PASSWORD || undefined;

  const redisCommonOptions = {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    retryStrategy: (times: number) => {
      const delay = Math.min(times * 50, 2000);
      return delay;
    },
  };

  redisClient = redisUrl
    ? new Redis(redisUrl, redisCommonOptions)
    : new Redis({
        host: redisHost,
        port: redisPort,
        password: redisPassword,
        ...redisCommonOptions,
      });

  redisClient.on('error', (err) => {
    console.error('[Redis] Client Error:', err);
  });

  redisClient.on('connect', () => {
    console.log('[Redis] Client Connected');
  });

  return redisClient;
}

export function getRedisClient(): Redis {
  if (!redisClient) {
    return initializeRedis();
  }
  return redisClient;
}

export interface SessionData {
  userId: string;
  userType: 'admin' | 'client';
  roleId: number;
  loginTime: number;
  lastActivity: number;
  idleTimeoutMinutes: number;
  absoluteTimeoutMinutes: number | null;
  ipAddress?: string;
  userAgent?: string;
}

export interface SessionTimeoutConfig {
  idleTimeoutMinutes: number;
  absoluteTimeoutMinutes: number | null;
  warningBeforeMinutes: number;
  isEnabled: boolean;
}

export async function createSession(
  userId: string,
  userType: 'admin' | 'client',
  roleId: number,
  config: SessionTimeoutConfig,
  metadata?: { ipAddress?: string; userAgent?: string }
): Promise<string> {
  const redis = getRedisClient();
  const sessionId = generateSessionId();
  const now = Date.now();

  const sessionData: SessionData = {
    userId,
    userType,
    roleId,
    loginTime: now,
    lastActivity: now,
    idleTimeoutMinutes: config.idleTimeoutMinutes,
    absoluteTimeoutMinutes: config.absoluteTimeoutMinutes,
    ipAddress: metadata?.ipAddress,
    userAgent: metadata?.userAgent,
  };

  const sessionKey = `session:${userId}:${sessionId}`;

  await redis.setex(
    sessionKey,
    config.idleTimeoutMinutes * 60,
    JSON.stringify(sessionData)
  );

  await redis.sadd(`user:${userId}:sessions`, sessionId);

  console.log('[Session] Created:', {
    userId,
    sessionId: `${sessionId.substring(0, 8)}...`,
    userType,
  });

  return sessionId;
}

export async function getSession(userId: string, sessionId: string): Promise<SessionData | null> {
  const redis = getRedisClient();
  const sessionKey = `session:${userId}:${sessionId}`;

  const data = await redis.get(sessionKey);
  if (!data) {
    return null;
  }

  return JSON.parse(data) as SessionData;
}

export async function destroySession(userId: string, sessionId: string): Promise<void> {
  const redis = getRedisClient();
  const sessionKey = `session:${userId}:${sessionId}`;

  await redis.del(sessionKey);
  await redis.srem(`user:${userId}:sessions`, sessionId);

  console.log('[Session] Destroyed:', {
    userId,
    sessionId: `${sessionId.substring(0, 8)}...`,
  });
}

export async function destroyAllUserSessions(userId: string): Promise<number> {
  const redis = getRedisClient();
  const sessions = await redis.smembers(`user:${userId}:sessions`);

  await Promise.all(sessions.map((sessionId) => destroySession(userId, sessionId)));

  return sessions.length;
}

export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    console.log('[Redis] Client Disconnected');
  }
}

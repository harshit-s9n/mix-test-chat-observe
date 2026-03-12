/**
 * Activity Logger - Core logging functionality
 *
 * This module provides comprehensive activity logging with:
 * - IP geolocation enrichment
 * - Feature Bus event publishing
 * - High-risk activity detection
 * - Pagination and filtering support
 */

import { PrismaClient } from '@prisma/client';
import { type LocationData, lookupIPLocation } from './geolocation';
import { publishEvent } from './featureBus';
import {
  AUDIT_EVENTS,
  isHighRiskActivity,
  calculateRiskLevel,
  getRiskReason,
} from '../events';

const prisma = new PrismaClient();

export interface ActivityLog {
  actorId?: string | null;
  externalActorId?: string | null;
  actorType?: 'internal' | 'external';
  contextId?: string | null;
  activityType: string;
  description: string;
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

export interface ActivityLogRecord {
  id: string;
  actor_id: string | null;
  external_actor_id: string | null;
  actor_type: string;
  context_id: string | null;
  activity_type: string;
  description: string;
  metadata: any;
  ip_address: string | null;
  user_agent: string | null;
  location_city: string | null;
  location_country: string | null;
  location_country_code: string | null;
  created_at: Date;
}

export interface PaginationResult {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export class ActivityLogger {
  /**
   * Log an activity with optional geolocation enrichment
   *
   * @param activity - Activity details
   * @returns True if logged successfully
   */
  static async logActivity(activity: ActivityLog): Promise<boolean> {
    try {
      if (!activity.activityType || !activity.description) {
        console.error('[ActivityLogger] Missing required fields: activityType and description');
        return false;
      }

      // Determine actor type
      const actorType = activity.actorType || 'internal';

      // Lookup IP location (non-blocking, failures are handled gracefully)
      let locationData: LocationData | null = null;
      if (activity.ipAddress && activity.ipAddress !== 'unknown') {
        try {
          locationData = await lookupIPLocation(activity.ipAddress);
        } catch (error) {
          console.debug('[ActivityLogger] IP location lookup failed, continuing without location data', error);
        }
      }

      // Save to database
      const savedLog = await prisma.activity_logs.create({
        data: {
          actor_id: actorType === 'internal' ? activity.actorId : null,
          external_actor_id: actorType === 'external' ? activity.externalActorId : null,
          actor_type: actorType,
          context_id: activity.contextId || null,
          activity_type: activity.activityType,
          description: activity.description,
          metadata: activity.metadata ? JSON.stringify(activity.metadata) : null,
          ip_address: activity.ipAddress || 'unknown',
          user_agent: activity.userAgent || 'unknown',
          location_city: locationData?.city || null,
          location_country: locationData?.country || null,
          location_country_code: locationData?.countryCode || null,
        },
      });

      // Publish event to Feature Bus
      await publishEvent(AUDIT_EVENTS.ACTIVITY_LOGGED, {
        logId: savedLog.id,
        activityType: savedLog.activity_type,
        actorId: savedLog.actor_id,
        externalActorId: savedLog.external_actor_id,
        actorType: savedLog.actor_type,
        contextId: savedLog.context_id,
        description: savedLog.description,
        timestamp: savedLog.created_at.toISOString(),
        ipAddress: savedLog.ip_address,
        location: {
          city: locationData?.city,
          country: locationData?.country,
          countryCode: locationData?.countryCode,
        },
      });

      // Check for high-risk activities
      if (isHighRiskActivity(activity.activityType)) {
        const riskLevel = calculateRiskLevel(activity.activityType, activity.metadata);
        const riskReason = getRiskReason(activity.activityType, activity.metadata);

        await publishEvent(AUDIT_EVENTS.HIGH_RISK_ACTIVITY, {
          logId: savedLog.id,
          activityType: savedLog.activity_type,
          actorId: savedLog.actor_id || savedLog.external_actor_id,
          actorType: savedLog.actor_type,
          riskLevel,
          reason: riskReason,
          timestamp: savedLog.created_at.toISOString(),
          ipAddress: savedLog.ip_address,
          metadata: activity.metadata,
        });
      }

      return true;
    } catch (error) {
      console.error('[ActivityLogger] Failed to log activity:', error);
      return false;
    }
  }

  /**
   * Get activities with pagination and filtering
   *
   * @param page - Page number (1-indexed)
   * @param limit - Number of records per page
   * @param filters - Optional filters
   * @returns Activities and pagination info
   */
  static async getActivities(
    page: number = 1,
    limit: number = 50,
    filters?: {
      actorId?: string;
      externalActorId?: string;
      actorType?: 'internal' | 'external';
      contextId?: string;
      activityType?: string;
      activityTypes?: string[];
      search?: string;
      startDate?: Date;
      endDate?: Date;
    }
  ): Promise<{ activities: ActivityLogRecord[]; pagination: PaginationResult }> {
    try {
      const offset = (page - 1) * limit;

      // Build where clause
      const where: any = {};

      if (filters?.actorId) {
        where.actor_id = filters.actorId;
      }

      if (filters?.externalActorId) {
        where.external_actor_id = filters.externalActorId;
      }

      if (filters?.actorType) {
        where.actor_type = filters.actorType;
      }

      if (filters?.contextId) {
        where.context_id = filters.contextId;
      }

      if (filters?.activityType) {
        where.activity_type = filters.activityType;
      }

      if (filters?.activityTypes && filters.activityTypes.length > 0) {
        where.activity_type = { in: filters.activityTypes };
      }

      if (filters?.search) {
        where.OR = [
          { activity_type: { contains: filters.search, mode: 'insensitive' } },
          { description: { contains: filters.search, mode: 'insensitive' } },
        ];
      }

      if (filters?.startDate || filters?.endDate) {
        where.created_at = {};
        if (filters.startDate) {
          where.created_at.gte = filters.startDate;
        }
        if (filters.endDate) {
          where.created_at.lte = filters.endDate;
        }
      }

      // Get total count
      const total = await prisma.activity_logs.count({ where });

      // Get activities
      const activities = await prisma.activity_logs.findMany({
        where,
        orderBy: { created_at: 'desc' },
        take: limit,
        skip: offset,
      });

      const totalPages = Math.ceil(total / limit);

      return {
        activities: activities as ActivityLogRecord[],
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      console.error('[ActivityLogger] Failed to fetch activities:', error);
      return {
        activities: [],
        pagination: {
          page: 1,
          limit: 50,
          total: 0,
          totalPages: 0,
          hasNext: false,
          hasPrev: false,
        },
      };
    }
  }

  /**
   * Get all unique activity types
   *
   * @returns Array of activity types
   */
  static async getActivityTypes(): Promise<string[]> {
    try {
      const result = await prisma.activity_logs.findMany({
        select: { activity_type: true },
        distinct: ['activity_type'],
        orderBy: { activity_type: 'asc' },
      });
      return result.map((r) => r.activity_type);
    } catch (error) {
      console.error('[ActivityLogger] Failed to fetch activity types:', error);
      return [];
    }
  }

  /**
   * Get activity statistics
   *
   * @param filters - Optional filters
   * @returns Activity statistics
   */
  static async getStatistics(filters?: {
    startDate?: Date;
    endDate?: Date;
    contextId?: string;
  }): Promise<{
    totalActivities: number;
    uniqueActors: number;
    activityByType: Array<{ activityType: string; count: number }>;
    geographicDistribution: Array<{ country: string; count: number }>;
  }> {
    try {
      const where: any = {};

      if (filters?.startDate || filters?.endDate) {
        where.created_at = {};
        if (filters.startDate) {
          where.created_at.gte = filters.startDate;
        }
        if (filters.endDate) {
          where.created_at.lte = filters.endDate;
        }
      }

      if (filters?.contextId) {
        where.context_id = filters.contextId;
      }

      // Total activities
      const totalActivities = await prisma.activity_logs.count({ where });

      // Unique actors (combine internal and external)
      const internalActors = await prisma.activity_logs.findMany({
        where: { ...where, actor_id: { not: null } },
        select: { actor_id: true },
        distinct: ['actor_id'],
      });

      const externalActors = await prisma.activity_logs.findMany({
        where: { ...where, external_actor_id: { not: null } },
        select: { external_actor_id: true },
        distinct: ['external_actor_id'],
      });

      const uniqueActors = internalActors.length + externalActors.length;

      // Activity by type
      const activityByTypeRaw = await prisma.activity_logs.groupBy({
        by: ['activity_type'],
        where,
        _count: true,
        orderBy: { _count: { activity_type: 'desc' } },
      });

      const activityByType = activityByTypeRaw.map((item) => ({
        activityType: item.activity_type,
        count: item._count,
      }));

      // Geographic distribution
      const geoDistRaw = await prisma.activity_logs.groupBy({
        by: ['location_country'],
        where: {
          ...where,
          location_country: { not: null },
        },
        _count: true,
        orderBy: { _count: { location_country: 'desc' } },
      });

      const geographicDistribution = geoDistRaw.map((item) => ({
        country: item.location_country || 'Unknown',
        count: item._count,
      }));

      return {
        totalActivities,
        uniqueActors,
        activityByType,
        geographicDistribution,
      };
    } catch (error) {
      console.error('[ActivityLogger] Failed to fetch statistics:', error);
      return {
        totalActivities: 0,
        uniqueActors: 0,
        activityByType: [],
        geographicDistribution: [],
      };
    }
  }

  /**
   * Check if an actor has exceeded activity thresholds (for anomaly detection)
   *
   * @param actorId - Actor ID (internal or external)
   * @param actorType - Actor type
   * @param threshold - Maximum number of activities
   * @param timeWindow - Time window in milliseconds
   * @returns True if threshold exceeded
   */
  static async checkActivityThreshold(
    actorId: string,
    actorType: 'internal' | 'external',
    threshold: number,
    timeWindow: number
  ): Promise<boolean> {
    try {
      const since = new Date(Date.now() - timeWindow);

      const where: any = {
        created_at: { gte: since },
      };

      if (actorType === 'internal') {
        where.actor_id = actorId;
      } else {
        where.external_actor_id = actorId;
      }

      const count = await prisma.activity_logs.count({ where });

      return count > threshold;
    } catch (error) {
      console.error('[ActivityLogger] Failed to check activity threshold:', error);
      return false;
    }
  }
}

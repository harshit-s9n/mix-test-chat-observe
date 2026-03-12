/**
 * Activity Logs API Routes
 *
 * Provides REST API endpoints for activity logging and querying
 */

import express, { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { ActivityLogger } from '../lib/activityLogger';

const router = express.Router();

// Rate limiter: 100 requests per minute per IP
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  message: 'Too many requests. Please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(limiter);

/**
 * JWT Authentication Middleware
 */
interface JwtPayload {
  id: string;
  role_id?: number;
  role?: string;
  iat?: number;
  exp?: number;
}

async function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const token = authHeader.substring(7);
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      console.error('[Auth] JWT_SECRET not configured');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    try {
      const decoded = jwt.verify(token, secret) as JwtPayload;
      (req as any).user = decoded;
      next();
    } catch (error) {
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }
  } catch (error) {
    console.error('[Auth] Authentication error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Helper to extract IP address and user agent from request
 */
function extractRequestMetadata(req: Request) {
  const ipAddress =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    'unknown';

  const userAgent = req.headers['user-agent'] || 'unknown';

  return { ipAddress, userAgent };
}

/**
 * POST /api/v1/activity-logs
 * Log a new activity
 */
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const {
      actorId,
      externalActorId,
      actorType,
      contextId,
      activityType,
      description,
      metadata,
      ipAddress: providedIp,
      userAgent: providedUserAgent,
    } = req.body;

    // Validate required fields
    if (!activityType || !description) {
      return res.status(400).json({
        error: 'Missing required fields: activityType and description',
      });
    }

    // Extract request metadata if not provided
    const { ipAddress, userAgent } = extractRequestMetadata(req);

    // Log the activity
    const success = await ActivityLogger.logActivity({
      actorId: actorId || (req as any).user?.id,
      externalActorId,
      actorType: actorType || 'internal',
      contextId,
      activityType,
      description,
      metadata,
      ipAddress: providedIp || ipAddress,
      userAgent: providedUserAgent || userAgent,
    });

    if (success) {
      return res.status(201).json({
        success: true,
        message: 'Activity logged successfully',
      });
    } else {
      return res.status(500).json({
        error: 'Failed to log activity',
      });
    }
  } catch (error) {
    console.error('[ActivityLogs] Error logging activity:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/v1/activity-logs
 * Query activity logs with pagination and filters
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    // Parse pagination parameters
    let page = parseInt(req.query.page as string) || 1;
    let limit = parseInt(req.query.limit as string) || 50;

    // Bounds checking
    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1) limit = 50;
    limit = Math.min(limit, 100); // Max 100 per page

    // Parse filters
    const filters: any = {};

    if (req.query.actorId) {
      filters.actorId = req.query.actorId as string;
    }

    if (req.query.externalActorId) {
      filters.externalActorId = req.query.externalActorId as string;
    }

    if (req.query.actorType) {
      const actorType = req.query.actorType as string;
      if (actorType === 'internal' || actorType === 'external') {
        filters.actorType = actorType;
      }
    }

    if (req.query.contextId) {
      filters.contextId = req.query.contextId as string;
    }

    if (req.query.activityType) {
      filters.activityType = req.query.activityType as string;
    }

    if (req.query.activityTypes) {
      const types = (req.query.activityTypes as string).split(',').filter((t) => t.trim());
      if (types.length > 0) {
        filters.activityTypes = types;
      }
    }

    if (req.query.search) {
      filters.search = (req.query.search as string).trim();
    }

    if (req.query.startDate) {
      filters.startDate = new Date(req.query.startDate as string);
    }

    if (req.query.endDate) {
      filters.endDate = new Date(req.query.endDate as string);
    }

    // Get activities
    const result = await ActivityLogger.getActivities(page, limit, filters);

    return res.status(200).json({
      activities: result.activities,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('[ActivityLogs] Error fetching activities:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/v1/activity-logs/types
 * Get all unique activity types
 */
router.get('/types', authenticate, async (req: Request, res: Response) => {
  try {
    const activityTypes = await ActivityLogger.getActivityTypes();
    return res.status(200).json({ activityTypes });
  } catch (error) {
    console.error('[ActivityLogs] Error fetching activity types:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/v1/activity-logs/statistics
 * Get activity statistics
 */
router.get('/statistics', authenticate, async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.startDate) {
      filters.startDate = new Date(req.query.startDate as string);
    }

    if (req.query.endDate) {
      filters.endDate = new Date(req.query.endDate as string);
    }

    if (req.query.contextId) {
      filters.contextId = req.query.contextId as string;
    }

    const statistics = await ActivityLogger.getStatistics(filters);
    return res.status(200).json(statistics);
  } catch (error) {
    console.error('[ActivityLogs] Error fetching statistics:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/v1/activity-logs/actor/:actorId
 * Get activities for a specific actor
 */
router.get('/actor/:actorId', authenticate, async (req: Request, res: Response) => {
  try {
    const { actorId } = req.params;
    const actorType = (req.query.actorType as string) || 'internal';

    let page = parseInt(req.query.page as string) || 1;
    let limit = parseInt(req.query.limit as string) || 50;

    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1) limit = 50;
    limit = Math.min(limit, 100);

    const filters: any = {};

    if (actorType === 'internal') {
      filters.actorId = actorId;
      filters.actorType = 'internal';
    } else if (actorType === 'external') {
      filters.externalActorId = actorId;
      filters.actorType = 'external';
    }

    const result = await ActivityLogger.getActivities(page, limit, filters);

    return res.status(200).json({
      activities: result.activities,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('[ActivityLogs] Error fetching actor activities:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/v1/activity-logs/context/:contextId
 * Get activities for a specific context/project
 */
router.get('/context/:contextId', authenticate, async (req: Request, res: Response) => {
  try {
    const { contextId } = req.params;

    let page = parseInt(req.query.page as string) || 1;
    let limit = parseInt(req.query.limit as string) || 50;

    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1) limit = 50;
    limit = Math.min(limit, 100);

    const filters = { contextId };

    const result = await ActivityLogger.getActivities(page, limit, filters);

    return res.status(200).json({
      activities: result.activities,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('[ActivityLogs] Error fetching context activities:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

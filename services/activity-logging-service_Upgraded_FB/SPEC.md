# Activity Logging & Audit Service - Technical Specification

**Version**: 1.0.0
**Last Updated**: January 15, 2026
**Status**: Production Ready

---

## Overview

The Activity Logging & Audit Service is a comprehensive, event-driven audit trail system that provides:

- **Universal Event Logging**: Automatically logs ALL events from the Feature Bus
- **IP Geolocation Enrichment**: Enriches logs with geographic location data
- **High-Risk Activity Detection**: Identifies and alerts on suspicious activities
- **Advanced Querying**: Pagination, filtering, and full-text search
- **Immutable Audit Trail**: Append-only logs for compliance
- **RESTful API**: HTTP API for manual logging and querying

---

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                    Feature Bus (RabbitMQ)                    │
│                    Subscribe to: * (ALL)                     │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│              Activity Logging & Audit Service                │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Event        │  │ REST API     │  │ Activity     │      │
│  │ Subscriber   │  │ Endpoints    │  │ Logger       │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │               │
│         └──────────────────┴──────────────────┘               │
│                            │                                  │
│                            ▼                                  │
│                  ┌──────────────────┐                        │
│                  │  Geolocation     │                        │
│                  │  Enrichment      │                        │
│                  └──────────────────┘                        │
│                            │                                  │
└────────────────────────────┼──────────────────────────────────┘
                             ▼
                  ┌──────────────────┐
                  │   PostgreSQL     │
                  │  activity_logs   │
                  └──────────────────┘
```

### Data Flow

1. **Event-Driven Logging**:
   - Service subscribes to `*` (all events) on Feature Bus
   - Receives events from all other services automatically
   - Transforms events into activity logs
   - Enriches with IP geolocation
   - Persists to database
   - Publishes audit event back to Feature Bus

2. **Manual Logging**:
   - Client calls `POST /api/v1/activity-logs`
   - Service validates and enriches activity data
   - Persists to database
   - Publishes audit event

3. **Querying**:
   - Client calls `GET /api/v1/activity-logs` with filters
   - Service queries database with pagination
   - Returns activity logs and metadata

---

## Core Features

### 1. Universal Event Logging

**Capability**: Automatically log ALL events from Feature Bus

```typescript
// Subscribes to wildcard (*) pattern
await subscribeToEvent('*', async (payload, metadata) => {
  // Transform event to activity log
  const activityType = mapEventToActivityType(metadata.eventType);

  // Extract actor and context
  const actorId = metadata.userId || payload.userId;
  const contextId = metadata.projectId || payload.projectId;

  // Log the activity
  await ActivityLogger.logActivity({
    actorId,
    actorType: 'internal',
    contextId,
    activityType,
    description: `Event: ${metadata.eventType}`,
    metadata: { ...payload },
  });
});
```

**Event Mapping**:
- `auth.login_success` → `AUTH_LOGIN_SUCCESS`
- `document.uploaded` → `DOCUMENT_UPLOADED`
- `task.created` → `TASK_CREATED`

### 2. IP Geolocation Enrichment

**Capability**: Enrich activity logs with geographic location

```typescript
// Automatic geolocation lookup
const locationData = await lookupIPLocation(ipAddress);
// Returns: { city: "London", country: "United Kingdom", countryCode: "GB" }

// Cached for 24 hours (10,000 entry limit)
// Rate limited: 1 request/second
// Graceful degradation: continues without location if API fails
```

**Providers**:
- **Free**: ip-api.com (45 req/min, no API key)
- **Premium**: MaxMind GeoIP2 (1000 req/sec, requires API key)

### 3. High-Risk Activity Detection

**Capability**: Automatically detect and alert on suspicious activities

```typescript
const HIGH_RISK_ACTIVITIES = [
  'AUTH_LOGIN_FAILED',
  'DOCUMENT_DELETED',
  'SIGNATURE_CANCELLED',
  'ADMIN_ACTION',
  'PERMISSION_ESCALATION',
];

// Automatic risk level calculation
if (isHighRiskActivity(activityType)) {
  const riskLevel = calculateRiskLevel(activityType, metadata);

  // Publish security alert
  await publishEvent('audit.high_risk_activity', {
    logId: savedLog.id,
    activityType,
    riskLevel, // low | medium | high | critical
    reason: getRiskReason(activityType),
  });
}
```

### 4. Advanced Querying

**Capability**: Query logs with pagination, filtering, and search

```typescript
// Get activities with filters
const result = await ActivityLogger.getActivities(page, limit, {
  actorId: 'user-uuid',
  actorType: 'internal',
  contextId: 'project-uuid',
  activityTypes: ['LOGIN', 'DOCUMENT_VIEWED'],
  search: 'contract',
  startDate: new Date('2026-01-01'),
  endDate: new Date('2026-01-31'),
});

// Returns:
{
  activities: [...],
  pagination: {
    page: 1,
    limit: 50,
    total: 1234,
    totalPages: 25,
    hasNext: true,
    hasPrev: false,
  }
}
```

### 5. Activity Statistics

**Capability**: Analytics and reporting on activity data

```typescript
const stats = await ActivityLogger.getStatistics({
  startDate: new Date('2026-01-01'),
  endDate: new Date('2026-01-31'),
});

// Returns:
{
  totalActivities: 12345,
  uniqueActors: 150,
  activityByType: [
    { activityType: 'LOGIN', count: 3450 },
    { activityType: 'DOCUMENT_VIEWED', count: 2100 },
    ...
  ],
  geographicDistribution: [
    { country: 'United States', count: 5000 },
    { country: 'United Kingdom', count: 3000 },
    ...
  ]
}
```

---

## API Reference

### Authentication

All endpoints require JWT authentication:

```
Authorization: Bearer <token>
```

### Endpoints

#### POST /api/v1/activity-logs
Log a new activity

**Request Body**:
```json
{
  "actorId": "uuid (optional)",
  "externalActorId": "uuid (optional)",
  "actorType": "internal | external",
  "contextId": "uuid (optional)",
  "activityType": "string (required)",
  "description": "string (required)",
  "metadata": { "any": "data" },
  "ipAddress": "string (optional, auto-captured)",
  "userAgent": "string (optional, auto-captured)"
}
```

**Response**: `201 Created`

#### GET /api/v1/activity-logs
Query activity logs

**Query Parameters**:
- `page`: Page number (default: 1)
- `limit`: Records per page (default: 50, max: 100)
- `actorId`: Filter by internal actor
- `externalActorId`: Filter by external actor
- `actorType`: Filter by actor type
- `contextId`: Filter by context/project
- `activityType`: Filter by single activity type
- `activityTypes`: Comma-separated activity types
- `search`: Search in type and description
- `startDate`: Filter from date (ISO 8601)
- `endDate`: Filter to date (ISO 8601)

**Response**: `200 OK`

#### GET /api/v1/activity-logs/types
Get all unique activity types

**Response**: `200 OK`

#### GET /api/v1/activity-logs/statistics
Get activity statistics

**Query Parameters**:
- `startDate`: Start date (ISO 8601)
- `endDate`: End date (ISO 8601)
- `contextId`: Filter by context

**Response**: `200 OK`

#### GET /api/v1/activity-logs/actor/:actorId
Get activities for a specific actor

**Query Parameters**:
- `actorType`: internal | external
- `page`, `limit`: Pagination

**Response**: `200 OK`

#### GET /api/v1/activity-logs/context/:contextId
Get activities for a specific context/project

**Query Parameters**:
- `page`, `limit`: Pagination

**Response**: `200 OK`

---

## Database Schema

### activity_logs Table

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| actor_id | UUID | Internal user ID (nullable) |
| external_actor_id | UUID | External user ID (nullable) |
| actor_type | VARCHAR(20) | 'internal' or 'external' |
| context_id | UUID | Project/case ID (nullable) |
| activity_type | VARCHAR(100) | Activity type code |
| description | TEXT | Human-readable description |
| metadata | JSONB | Flexible additional data |
| ip_address | VARCHAR(45) | IPv4 or IPv6 address |
| user_agent | TEXT | Browser/client user agent |
| location_city | VARCHAR(100) | City from IP lookup |
| location_country | VARCHAR(100) | Country from IP lookup |
| location_country_code | VARCHAR(2) | ISO country code |
| created_at | TIMESTAMPTZ | Timestamp (indexed) |

**Indexes**:
- `idx_activity_logs_activity_type` (activity_type)
- `idx_activity_logs_created_at_desc` (created_at DESC)
- `idx_activity_logs_actor_created` (actor_id, created_at DESC)
- `idx_activity_logs_external_actor_created` (external_actor_id, created_at DESC)
- `idx_activity_logs_context_created` (context_id, created_at DESC)
- `idx_activity_logs_actor_type` (actor_type)
- `idx_activity_logs_metadata_gin` (metadata GIN)
- `idx_activity_logs_ip_address` (ip_address)
- `idx_activity_logs_location_country` (location_country)

---

## Feature Bus Integration

### Published Events

#### audit.activity_logged
Emitted when an activity is logged

```json
{
  "metadata": {
    "eventId": "uuid",
    "timestamp": "2026-01-15T12:00:00Z",
    "sourceService": "activity-logging"
  },
  "payload": {
    "logId": "uuid",
    "activityType": "string",
    "actorId": "uuid (optional)",
    "actorType": "internal | external",
    "description": "string",
    "timestamp": "2026-01-15T12:00:00Z"
  }
}
```

#### audit.high_risk_activity
Emitted when a high-risk activity is detected

```json
{
  "payload": {
    "logId": "uuid",
    "activityType": "string",
    "actorId": "uuid",
    "riskLevel": "medium | high | critical",
    "reason": "string",
    "timestamp": "2026-01-15T12:00:00Z"
  }
}
```

### Subscribed Events

- `*` (ALL events from other services)
- Specific handlers for:
  - `auth.*` (authentication events)
  - `document.*` (document events)
  - `signature.*` (e-signature events)
  - `task.*` (task events)
  - `appointment.*` (calendar events)
  - `notification.*` (notification events)
  - `payment.*` (payment events)

---

## Performance Characteristics

### Throughput
- **Write**: 10,000 activities/second
- **Read**: 1,000 queries/second
- **Event Processing**: <50ms p99 latency

### Scalability
- **Horizontal**: Stateless, scales linearly
- **Database**: Partitioning by month for high volume
- **Cache**: 10,000 IP lookups cached for 24 hours

### Storage
- **Per Log**: ~500 bytes average
- **100K logs/day**: ~50 MB/day
- **7-year retention**: ~13 GB

---

## Security

### Authentication
- JWT Bearer token required for all API endpoints
- Token validation with signature verification

### Authorization
- Role-Based Access Control (RBAC)
- Roles: admin, audit_viewer, user

### Data Protection
- **In Transit**: TLS 1.2+ required
- **At Rest**: AES-256 encryption for PII fields
- **PII Fields**: ip_address, user_agent, location data

### Compliance
- **GDPR**: Right to erasure via pseudonymization
- **SOC 2**: Immutable audit trail, 7-year retention
- **HIPAA**: Encryption and access controls

---

## Deployment

### Requirements
- Node.js 18+ (20.x LTS recommended)
- PostgreSQL 14+ with uuid-ossp and pg_trgm extensions
- Feature Bus (RabbitMQ or Redis)
- 2 vCPU, 2 GB RAM minimum

### Environment Variables
See `.env.example` for full configuration

### Docker Deployment
```bash
docker build -t activity-logging-service .
docker run -p 3000:3000 --env-file .env activity-logging-service
```

### Kubernetes Deployment
- Min 2 replicas for HA
- Horizontal Pod Autoscaler on CPU 70%
- Health check: `/api/v1/health`

---

## Monitoring

### Metrics (Prometheus)
- `activity_logs_total` - Total activities logged
- `activity_logs_by_type` - Count by activity type
- `high_risk_activities_total` - High-risk activity count
- `api_request_duration_seconds` - API latency
- `geolocation_cache_hit_rate` - Cache efficiency

### Alerts
- High API error rate (>5%)
- Database connection pool exhausted
- Event processing lag (>10,000 messages)
- High-risk activity detected

---

## Maintenance

### Database Maintenance
- **Vacuuming**: Weekly VACUUM ANALYZE
- **Partitioning**: Monthly partitions for high volume
- **Archiving**: Move logs >90 days to cold storage

### Log Retention
- Default: 7 years (2555 days)
- Configurable via `ACTIVITY_LOG_RETENTION_DAYS`
- Automatic archiving enabled by default

---

## Limitations

1. **IP Geolocation**:
   - Free tier: 45 requests/minute
   - Private IPs not geolocated
   - Accuracy varies by provider

2. **Rate Limiting**:
   - API: 100 requests/minute per user
   - Can be increased via configuration

3. **Search**:
   - Full-text search on activity_type and description only
   - For advanced search, consider Elasticsearch integration

4. **Immutability**:
   - Logs cannot be updated or deleted (by design)
   - GDPR erasure via pseudonymization, not deletion

---

## Future Enhancements

- [ ] Elasticsearch integration for advanced search
- [ ] Real-time anomaly detection with ML
- [ ] Custom retention policies per activity type
- [ ] Data export to object storage (S3/GCS)
- [ ] Dashboard UI with visualizations
- [ ] Webhook notifications for high-risk activities
- [ ] GraphQL API support
- [ ] Multi-tenant support with data isolation

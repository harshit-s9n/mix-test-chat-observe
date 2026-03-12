# Activity Logging & Audit Service

A comprehensive, event-driven activity logging and audit trail system with IP geolocation, Feature Bus integration, and advanced querying capabilities.

## Features

✅ **Universal Event Logging** - Automatically logs ALL events from Feature Bus
✅ **IP Geolocation Enrichment** - Enriches logs with city, country, and country code
✅ **High-Risk Activity Detection** - Identifies and alerts on suspicious activities
✅ **RESTful API** - HTTP API for manual logging and querying
✅ **Advanced Filtering** - Pagination, search, date ranges, and more
✅ **Immutable Audit Trail** - Append-only logs for compliance
✅ **Analytics & Statistics** - Activity patterns and geographic distribution
✅ **Production Ready** - Rate limiting, security headers, health checks

---

## Quick Start

### 1. Installation

```bash
npm install
```

### 2. Configuration

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Edit `.env`:

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/activity_logging

# Authentication
JWT_SECRET=your-secret-key-change-in-production

# Feature Bus
FEATURE_BUS_URL=http://localhost:4000

# Server
PORT=3000
```

### 3. Database Setup

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate
```

### 4. Start the Service

```bash
# Development mode
npm run dev

# Production mode
npm run build
npm start
```

The service will be available at `http://localhost:3000`

---

## Usage Examples

### Manual Activity Logging

#### Log a User Login

```bash
curl -X POST http://localhost:3000/api/v1/activity-logs \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "actorId": "user-uuid-123",
    "actorType": "internal",
    "activityType": "USER_LOGIN",
    "description": "John Doe logged in successfully",
    "metadata": {
      "email": "john@example.com",
      "device": "Chrome on MacOS"
    }
  }'
```

#### Log a Document Upload

```bash
curl -X POST http://localhost:3000/api/v1/activity-logs \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "actorId": "user-uuid-456",
    "actorType": "internal",
    "contextId": "project-uuid-789",
    "activityType": "DOCUMENT_UPLOADED",
    "description": "Jane Smith uploaded contract.pdf to Project Alpha",
    "metadata": {
      "documentId": "doc-uuid-321",
      "filename": "contract.pdf",
      "fileSize": 1024000,
      "mimeType": "application/pdf"
    }
  }'
```

#### Log a Client Activity

```bash
curl -X POST http://localhost:3000/api/v1/activity-logs \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalActorId": "client-uuid-999",
    "actorType": "external",
    "contextId": "project-uuid-789",
    "activityType": "CLIENT_DOCUMENT_VIEWED",
    "description": "Client viewed contract.pdf",
    "metadata": {
      "documentId": "doc-uuid-321",
      "viewDuration": 120
    }
  }'
```

### Querying Activity Logs

#### Get Recent Activities

```bash
curl -X GET "http://localhost:3000/api/v1/activity-logs?page=1&limit=20" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response**:
```json
{
  "activities": [
    {
      "id": "log-uuid-1",
      "actor_id": "user-uuid-123",
      "actor_type": "internal",
      "activity_type": "USER_LOGIN",
      "description": "John Doe logged in successfully",
      "ip_address": "203.0.113.42",
      "location_city": "London",
      "location_country": "United Kingdom",
      "location_country_code": "GB",
      "created_at": "2026-01-15T12:34:56Z",
      "metadata": {
        "email": "john@example.com",
        "device": "Chrome on MacOS"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1234,
    "totalPages": 62,
    "hasNext": true,
    "hasPrev": false
  }
}
```

#### Filter by Activity Type

```bash
curl -X GET "http://localhost:3000/api/v1/activity-logs?activityType=DOCUMENT_UPLOADED" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Filter by Multiple Activity Types

```bash
curl -X GET "http://localhost:3000/api/v1/activity-logs?activityTypes=LOGIN,LOGOUT,PASSWORD_CHANGED" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Filter by Actor

```bash
curl -X GET "http://localhost:3000/api/v1/activity-logs?actorId=user-uuid-123" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Filter by Context/Project

```bash
curl -X GET "http://localhost:3000/api/v1/activity-logs?contextId=project-uuid-789" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Filter by Date Range

```bash
curl -X GET "http://localhost:3000/api/v1/activity-logs?startDate=2026-01-01T00:00:00Z&endDate=2026-01-31T23:59:59Z" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Search Activities

```bash
curl -X GET "http://localhost:3000/api/v1/activity-logs?search=contract" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Get User Activities

```bash
curl -X GET "http://localhost:3000/api/v1/activity-logs/actor/user-uuid-123?actorType=internal" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Get Client Activities

```bash
curl -X GET "http://localhost:3000/api/v1/activity-logs/actor/client-uuid-999?actorType=external" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Get Project Activities

```bash
curl -X GET "http://localhost:3000/api/v1/activity-logs/context/project-uuid-789" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Get Activity Types

```bash
curl -X GET "http://localhost:3000/api/v1/activity-logs/types" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response**:
```json
{
  "activityTypes": [
    "APPOINTMENT_CANCELLED",
    "APPOINTMENT_CREATED",
    "AUTH_LOGIN_FAILED",
    "AUTH_LOGIN_SUCCESS",
    "DOCUMENT_DELETED",
    "DOCUMENT_DOWNLOADED",
    "DOCUMENT_UPLOADED",
    "DOCUMENT_VIEWED",
    "TASK_COMPLETED",
    "TASK_CREATED"
  ]
}
```

### Get Activity Statistics

```bash
curl -X GET "http://localhost:3000/api/v1/activity-logs/statistics?startDate=2026-01-01T00:00:00Z&endDate=2026-01-31T23:59:59Z" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response**:
```json
{
  "totalActivities": 12345,
  "uniqueActors": 150,
  "activityByType": [
    {
      "activityType": "LOGIN",
      "count": 3450
    },
    {
      "activityType": "DOCUMENT_VIEWED",
      "count": 2100
    }
  ],
  "geographicDistribution": [
    {
      "country": "United States",
      "count": 5000
    },
    {
      "country": "United Kingdom",
      "count": 3000
    }
  ]
}
```

---

## Programmatic Usage

### TypeScript/JavaScript Example

```typescript
import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000/api/v1';
const JWT_TOKEN = 'your-jwt-token';

// Create axios instance with auth
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Authorization': `Bearer ${JWT_TOKEN}`,
    'Content-Type': 'application/json',
  },
});

// Log an activity
async function logActivity() {
  const response = await api.post('/activity-logs', {
    actorId: 'user-uuid-123',
    actorType: 'internal',
    activityType: 'DOCUMENT_DOWNLOADED',
    description: 'User downloaded report.pdf',
    metadata: {
      documentId: 'doc-uuid-456',
      filename: 'report.pdf',
    },
  });

  console.log('Activity logged:', response.data);
}

// Get activities with filters
async function getActivities() {
  const response = await api.get('/activity-logs', {
    params: {
      page: 1,
      limit: 50,
      actorId: 'user-uuid-123',
      activityTypes: 'DOCUMENT_UPLOADED,DOCUMENT_DOWNLOADED',
      startDate: '2026-01-01T00:00:00Z',
      endDate: '2026-01-31T23:59:59Z',
    },
  });

  console.log('Activities:', response.data.activities);
  console.log('Pagination:', response.data.pagination);
}

// Get statistics
async function getStatistics() {
  const response = await api.get('/activity-logs/statistics', {
    params: {
      startDate: '2026-01-01T00:00:00Z',
      endDate: '2026-01-31T23:59:59Z',
    },
  });

  console.log('Total activities:', response.data.totalActivities);
  console.log('Activity by type:', response.data.activityByType);
}
```

---

## Feature Bus Integration

This service automatically logs ALL events from the Feature Bus. No manual integration required!

### How It Works

1. **Service Subscribes to `*`** (all events)
2. **Receives events** from all other services
3. **Transforms events** into activity logs
4. **Enriches with IP geolocation**
5. **Persists to database**
6. **Publishes audit events**

### Example: Other Service Publishes Event

```typescript
// In your document service
import { publishEvent } from './featureBus';

await publishEvent('document.uploaded', {
  metadata: {
    eventId: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    sourceService: 'document-service',
    userId: 'user-uuid-123',
    projectId: 'project-uuid-789',
  },
  payload: {
    documentId: 'doc-uuid-456',
    filename: 'contract.pdf',
    fileSize: 1024000,
  },
});
```

### Activity Logging Service Automatically Logs It

```
Event received: document.uploaded
Transformed to: DOCUMENT_UPLOADED
Actor: user-uuid-123
Context: project-uuid-789
Logged with IP geolocation
Published: audit.activity_logged
```

### Subscribe to Audit Events

Other services can subscribe to audit events:

```typescript
import { subscribeToEvent } from './featureBus';

// Get notified when high-risk activities occur
await subscribeToEvent('audit.high_risk_activity', async (event) => {
  console.log('High-risk activity detected:', event.payload);

  // Send alert to security team
  await sendSecurityAlert({
    activityType: event.payload.activityType,
    actorId: event.payload.actorId,
    riskLevel: event.payload.riskLevel,
    reason: event.payload.reason,
  });
});
```

---

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment | `development` |
| `PORT` | Server port | `3000` |
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `JWT_SECRET` | JWT signing secret | Required |
| `FEATURE_BUS_URL` | Feature Bus server URL | `http://localhost:4000` |
| `ENABLE_GEOLOCATION` | Enable IP geolocation | `true` |
| `GEOLOCATION_API_KEY` | MaxMind API key (optional) | `null` |
| `ACTIVITY_LOG_RETENTION_DAYS` | Log retention period | `2555` (7 years) |
| `ACTIVITY_LOG_DEFAULT_PAGE_SIZE` | Default page size | `50` |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | `100` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window | `60000` (1 min) |

See `.env.example` for full configuration options.

---

## API Documentation

### Authentication

All API endpoints require JWT authentication:

```
Authorization: Bearer <your-jwt-token>
```

### Rate Limiting

- **100 requests per minute** per user
- Returns `429 Too Many Requests` when exceeded

### Error Responses

```json
{
  "error": "Error message here"
}
```

**Status Codes**:
- `400` - Bad Request (validation error)
- `401` - Unauthorized (missing/invalid token)
- `404` - Not Found
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error

---

## Health Check

```bash
curl http://localhost:3000/api/v1/health
```

**Response**:
```json
{
  "status": "healthy",
  "service": "activity-logging",
  "version": "1.0.0",
  "timestamp": "2026-01-15T12:34:56.789Z"
}
```

---

## Development

### Run in Development Mode

```bash
npm run dev
```

### Database Migrations

```bash
# Create a new migration
npm run prisma:migrate

# Apply migrations
npm run prisma:deploy

# Open Prisma Studio
npm run prisma:studio
```

### Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Linting and Formatting

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format
```

---

## Deployment

### Docker

```bash
# Build image
docker build -t activity-logging-service .

# Run container
docker run -p 3000:3000 --env-file .env activity-logging-service
```

### Docker Compose

```yaml
version: '3.8'
services:
  activity-logging:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://user:password@postgres:5432/activity_logging
      - JWT_SECRET=your-secret-key
      - FEATURE_BUS_URL=http://feature-bus:4000
    depends_on:
      - postgres
      - feature-bus

  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: activity_logging
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data

  feature-bus:
    image: rabbitmq:3-management
    ports:
      - "5672:5672"
      - "15672:15672"

volumes:
  postgres_data:
```

### Kubernetes

See `k8s/` directory for Kubernetes manifests.

---

## Monitoring

### Prometheus Metrics

Metrics are exposed at `/api/v1/metrics`

```bash
curl http://localhost:3000/api/v1/metrics
```

### Grafana Dashboard

Import the provided Grafana dashboard from `monitoring/grafana-dashboard.json`

---

## Troubleshooting

### Service won't start

1. Check database connection: `psql $DATABASE_URL`
2. Verify JWT_SECRET is set: `echo $JWT_SECRET`
3. Check Feature Bus connection: `curl $FEATURE_BUS_URL/health`

### No events being logged

1. Verify Feature Bus connection in logs
2. Check if other services are publishing events
3. Ensure `ENABLE_ACTIVITY_LOGGING=true`

### Geolocation not working

1. Check if using private IP addresses (not geolocated)
2. Verify rate limit not exceeded (45 req/min for free tier)
3. Set `GEOLOCATION_API_KEY` for premium service

### High memory usage

1. Clear geolocation cache periodically
2. Reduce `CACHE_MAX_SIZE` in geolocation.ts
3. Implement database partitioning for large datasets

---

## Support

- **Documentation**: See `SPEC.md` for technical details
- **Issues**: Report bugs on GitHub
- **Email**: support@yourcompany.com

---

## License

MIT License - see `LICENSE` file for details

---

## Changelog

### v1.0.0 (2026-01-15)
- Initial release
- Universal event logging from Feature Bus
- IP geolocation enrichment
- High-risk activity detection
- RESTful API with advanced filtering
- PostgreSQL storage with optimized indexes
- Rate limiting and security features

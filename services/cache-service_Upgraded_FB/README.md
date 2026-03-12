# Cache Service

A high-performance caching microservice built with Redis and PostgreSQL, designed for distributed systems requiring fast data access and temporary storage solutions.

## Overview

The Cache Service provides a robust caching layer that can be integrated into any microservices architecture. It supports both Redis for high-speed in-memory caching and PostgreSQL for persistent storage of cache metadata and configuration.

## Use Cases

### Beyond Original Domain (E-commerce)
- **Session Management**: Store user session data across distributed services
- **API Rate Limiting**: Cache request counts for rate limiting implementations
- **Real-time Analytics**: Cache computed analytics data for dashboard performance
- **Content Delivery**: Cache frequently accessed content (images, documents, etc.)
- **Authentication**: Store JWT tokens and authentication metadata
- **Search Results**: Cache search queries and results for faster response times
- **Geolocation Data**: Cache IP-to-location mappings for geo-based services
- **Microservice Communication**: Cache service discovery information

### Original Domain (E-commerce)
- Product catalog caching
- Shopping cart session storage
- User preference caching
- Inventory status caching
- Pricing rule caching

## Quick Start Guide

### Prerequisites
- Node.js 16+ or Bun runtime
- Redis 6.0+
- PostgreSQL 13+
- Docker (optional)

### Installation

```bash
# Clone the service
git clone <repository-url>
cd cache-service

# Install dependencies
npm install
# or
bun install
```

### Configuration

1. Copy the environment template:
```bash
cp .env.example .env
```

2. Configure your environment variables (see Configuration section)

3. Start the services:
```bash
# Start Redis
docker run -d -p 6379:6379 redis:alpine

# Start PostgreSQL
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=password postgres:alpine
```

### Running the Service

```bash
# Development mode
npm run dev
# or
bun run dev

# Production mode
npm run build
npm start
# or
bun run build
bun start
```

## Configuration Options

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| ADMIN_AUTH_TYPE | Admin authentication type | - | Yes |
| ADMIN_JWT_TOKEN_STORAGE_KEY | JWT token storage key | - | Yes |
| CHUNK | Data chunk size for processing | - | Yes |
| DATABASE_URL | PostgreSQL connection string | - | Yes |
| DB_HOST | Database host address | localhost | Yes |
| DB_PASSWORD | Database password | - | Yes |
| DB_TEMP_NAME | Temporary database name | - | Yes |
| DB_USERNAME | Database username | - | Yes |
| ENABLE_INDEX_MODULE | Enable indexing module | false | Yes |
| GENERATE_JEST_REPORT | Generate test reports | false | Yes |
| HMR_BIND_HOST | Hot module reload bind host | localhost | Yes |
| HMR_CLIENT_PORT | HMR client port | 3001 | Yes |
| HMR_HOST | HMR host | localhost | Yes |
| HMR_PORT | HMR port | 3000 | Yes |
| HMR_PROTOCOL | HMR protocol | ws | Yes |
| JEST_WORKER_ID | Jest worker ID | 1 | Yes |
| LOG_LEVEL | Logging level | info | Yes |
| MEDUSA_FF_MEDUSA_V2 | Medusa V2 feature flag | false | Yes |
| MEDUSA_FF_RBAC | RBAC feature flag | false | Yes |
| MEDUSA_FF_TRANSLATION | Translation feature flag | false | Yes |
| POSTGRES_URL | PostgreSQL URL | - | Yes |
| REDIS_URL | Redis connection URL | redis://localhost:6379 | Yes |
| __MEDUSA_ADMIN_ADDITIONAL_ALLOWED_HOSTS | Additional allowed hosts | - | Yes |

### Cache Configuration

```typescript
// Redis cache configuration
const redisConfig = {
  url: process.env.REDIS_URL,
  retryDelayOnFailover: 100,
  enableReadyCheck: true,
  maxRetriesPerRequest: 3,
};

// Cache TTL settings
const cacheTTL = {
  short: 300,     // 5 minutes
  medium: 1800,   // 30 minutes
  long: 86400,   // 24 hours
  permanent: 0     // No expiration
};
```

## Event Flow Diagrams

### Cache Migration Flow
```
Client -> Cache Service: Request cache migration
Cache Service -> Redis: Backup existing cache
Cache Service -> PostgreSQL: Store migration metadata
Cache Service -> Event Bus: Publish cache.migrating
Cache Service -> Redis: Perform migration
Cache Service -> Event Bus: Publish cache.migrated
Client <- Cache Service: Migration complete
```

### Cache Reversion Flow
```
Client -> Cache Service: Request cache reversion
Cache Service -> PostgreSQL: Check reversion eligibility
Cache Service -> Event Bus: Publish cache.reverting
Cache Service -> Redis: Revert to previous state
Cache Service -> Event Bus: Publish cache.reverted
Client <- Cache Service: Reversion complete
```

## API Usage Examples

### Health Check
```bash
curl -X GET http://localhost:3000/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "version": "1.0.0"
}
```

### Cache Operations (via service integration)
```typescript
import { CacheService } from './services/cache-service';

const cache = new CacheService();

// Set cache with TTL
await cache.set('user:123', userData, 3600);

// Get cache
const user = await cache.get('user:123');

// Delete cache
await cache.delete('user:123');

// Clear all cache
await cache.clear();
```

## Event Integration Guide

### Publishing Events
```typescript
import { publishCacheMigrating, publishCacheMigrated } from './src/featureBus.module';

// Publish migration start
await publishCacheMigrating({
  migrationId: 'migration-123',
  timestamp: new Date(),
  sourceVersion: '1.0.0',
  targetVersion: '1.1.0'
});

// Publish migration complete
await publishCacheMigrated({
  migrationId: 'migration-123',
  timestamp: new Date(),
  success: true,
  recordsMigrated: 1500
});
```

### Subscribing to Events
```typescript
import { setupSubscribers } from './src/featureBus.module';

// Setup event subscribers
await setupSubscribers([
  {
    event: 'cache.migrated',
    handler: async (data) => {
      console.log('Cache migration completed:', data);
      // Handle migration completion
    }
  },
  {
    event: 'cache.reverted',
    handler: async (data) => {
      console.log('Cache reversion completed:', data);
      // Handle reversion completion
    }
  }
]);
```

## Migration Guide from Source Project

### Step 1: Export Existing Cache Data
```bash
# From source Medusa project
npm run export:cache-data
```

### Step 2: Configure New Service
```bash
# Clone and setup new cache service
git clone <cache-service-repo>
cd cache-service
npm install
```

### Step 3: Environment Configuration
Copy your existing cache configuration to the new service's environment variables.

### Step 4: Data Migration
```bash
# Run migration script
npm run migrate:cache-data -- --source <old-connection-string> --target <new-connection-string>
```

### Step 5: Service Integration
Update your existing services to point to the new cache service endpoint.

### Step 6: Validation
```bash
# Run health checks
curl http://localhost:3000/health

# Validate cache operations
npm run test:cache-operations
```

## Environment Variables Reference

### Core Service Variables
- `LOG_LEVEL`: Controls logging verbosity (debug, info, warn, error)
- `REDIS_URL`: Primary Redis connection for caching
- `POSTGRES_URL`: PostgreSQL connection for persistent storage
- `DATABASE_URL`: Alternative database connection string

### Development Variables
- `HMR_*`: Hot module reload configuration for development
- `JEST_WORKER_ID`: Test worker identification
- `GENERATE_JEST_REPORT`: Enable test report generation

### Feature Flags
- `MEDUSA_FF_MEDUSA_V2`: Enable Medusa V2 compatibility
- `MEDUSA_FF_RBAC`: Enable role-based access control
- `MEDUSA_FF_TRANSLATION`: Enable translation features
- `ENABLE_INDEX_MODULE`: Enable indexing capabilities

### Security Variables
- `ADMIN_AUTH_TYPE`: Authentication mechanism for admin access
- `ADMIN_JWT_TOKEN_STORAGE_KEY`: JWT token storage configuration
- `__MEDUSA_ADMIN_ADDITIONAL_ALLOWED_HOSTS`: Additional CORS hosts

## Troubleshooting

### Common Issues

1. **Redis Connection Failed**
   - Check Redis server status
   - Verify REDIS_URL configuration
   - Check network connectivity

2. **PostgreSQL Connection Failed**
   - Verify DATABASE_URL/POSTGRES_URL
   - Check database credentials
   - Ensure database exists

3. **Cache Migration Stuck**
   - Check event bus connectivity
   - Verify migration metadata in PostgreSQL
   - Review migration logs

4. **High Memory Usage**
   - Adjust Redis maxmemory policy
   - Implement cache eviction strategies
   - Monitor cache hit ratios

### Performance Tuning

```typescript
// Optimize Redis performance
const redisConfig = {
  maxmemory: '512mb',
  maxmemoryPolicy: 'allkeys-lru',
  tcpKeepalive: 60,
  timeout: 300
};

// Connection pooling
const poolConfig = {
  min: 5,
  max: 20,
  acquireTimeoutMillis: 30000,
  idleTimeoutMillis: 30000
};
```

## License

This service is part of the extracted microservices architecture and follows the licensing terms of the original project.
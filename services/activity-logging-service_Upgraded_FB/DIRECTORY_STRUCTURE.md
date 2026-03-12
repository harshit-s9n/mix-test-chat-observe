# Activity Logging Service - Directory Structure

```
activity-logging-service_Upgraded_FB/
│
├── contracts/                          # Service contracts (API, Events, Schema, etc.)
│   ├── api.contract.json              # REST API contract
│   ├── events.contract.json           # Feature Bus events contract
│   ├── schema.contract.json           # Database schema contract
│   ├── infra.contract.json            # Infrastructure requirements
│   └── dependencies.contract.json     # External dependencies
│
├── prisma/                            # Prisma ORM configuration
│   └── schema.prisma                  # Database schema definition
│
├── src/                               # Source code
│   ├── lib/                          # Core library modules
│   │   ├── featureBus.ts            # Feature Bus client & integration
│   │   ├── activityLogger.ts        # Core activity logging logic
│   │   └── geolocation.ts           # IP geolocation service
│   │
│   ├── routes/                       # HTTP API routes
│   │   └── activityLogs.ts          # Activity logs REST endpoints
│   │
│   ├── events.ts                     # Event definitions & mappings
│   └── main.ts                       # Application entry point
│
├── .env.example                       # Environment variables template
├── .gitignore                        # Git ignore rules
├── Dockerfile                        # Docker container definition
├── package.json                      # NPM dependencies & scripts
├── tsconfig.json                     # TypeScript configuration
│
├── README.md                         # Quick start & usage guide
├── SPEC.md                           # Technical specification
├── EXTRACTION_SUMMARY.md             # Extraction process details
└── DIRECTORY_STRUCTURE.md            # This file

```

## File Descriptions

### Contracts Directory

**Purpose**: Define service interfaces and requirements for integration

- **api.contract.json**: REST API endpoints, request/response schemas, authentication
- **events.contract.json**: Feature Bus events published/subscribed, event schemas
- **schema.contract.json**: Database tables, columns, indexes, constraints
- **infra.contract.json**: Infrastructure requirements (compute, storage, networking)
- **dependencies.contract.json**: External services, npm packages, system dependencies

### Prisma Directory

**Purpose**: Database schema management

- **schema.prisma**: Prisma schema defining `activity_logs` table with indexes

### Source Code (src/)

**Purpose**: Application implementation

#### lib/ - Core Modules

- **featureBus.ts**: Feature Bus client initialization, event publishing/subscribing
- **activityLogger.ts**: Activity logging logic, database operations, filtering
- **geolocation.ts**: IP-to-location lookup with caching and rate limiting

#### routes/ - API Routes

- **activityLogs.ts**: Express routes for REST API endpoints

#### Root Files

- **events.ts**: Event type definitions, mappings, high-risk detection logic
- **main.ts**: Application entry point, server setup, event subscriptions

### Configuration Files

- **.env.example**: Template for environment variables
- **tsconfig.json**: TypeScript compiler configuration
- **package.json**: Node.js dependencies and scripts

### Deployment Files

- **Dockerfile**: Multi-stage Docker build for production deployment
- **.gitignore**: Files to exclude from version control

### Documentation

- **README.md**: Quick start guide with usage examples
- **SPEC.md**: Detailed technical specification
- **EXTRACTION_SUMMARY.md**: How the service was extracted and generalized
- **DIRECTORY_STRUCTURE.md**: This file

## Key Design Decisions

### 1. Flat Source Structure

**Why**: Simple, small service doesn't need deep nesting
- All routes in `src/routes/`
- All libraries in `src/lib/`
- Easy to navigate and understand

### 2. Contracts-First Approach

**Why**: Clear interfaces enable independent development
- API contract defines REST endpoints before implementation
- Events contract defines Feature Bus integration
- Schema contract defines database structure

### 3. Prisma for Database

**Why**: Type-safe ORM with excellent migration support
- Schema defined in `prisma/schema.prisma`
- Migrations managed by Prisma CLI
- Auto-generated TypeScript types

### 4. Express for HTTP

**Why**: Mature, well-understood, minimal overhead
- Simple route definitions in `routes/`
- Middleware for auth, rate limiting, CORS
- Health check and metrics endpoints

### 5. Feature Bus Integration

**Why**: Event-driven architecture for automatic logging
- Subscribe to `*` (all events) for universal logging
- Publish audit events for security monitoring
- Decoupled from other services

## Development Workflow

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your settings

# 3. Setup database
npm run prisma:generate
npm run prisma:migrate

# 4. Start development server
npm run dev

# 5. Test the API
curl http://localhost:3000/api/v1/health
```

## Deployment Workflow

```bash
# 1. Build Docker image
docker build -t activity-logging-service .

# 2. Run with docker-compose
docker-compose up -d

# 3. Check health
curl http://localhost:3000/api/v1/health

# 4. View logs
docker-compose logs -f activity-logging
```

## Adding New Features

### Add a new API endpoint

1. Define route in `src/routes/activityLogs.ts`
2. Add logic to `src/lib/activityLogger.ts` if needed
3. Update `contracts/api.contract.json`
4. Update `README.md` with examples

### Add a new event subscription

1. Add event type to `src/events.ts`
2. Add subscription in `src/main.ts` setupEventSubscriptions()
3. Update `contracts/events.contract.json`

### Add a new database field

1. Update `prisma/schema.prisma`
2. Run `npm run prisma:migrate`
3. Update `contracts/schema.contract.json`
4. Update TypeScript interfaces in `src/lib/activityLogger.ts`

## File Size Reference

```
Total: ~150 KB (excluding node_modules)

contracts/          ~25 KB
  ├── api.contract.json              6 KB
  ├── events.contract.json           4 KB
  ├── schema.contract.json           7 KB
  ├── infra.contract.json            5 KB
  └── dependencies.contract.json     3 KB

src/                ~35 KB
  ├── lib/
  │   ├── featureBus.ts              3 KB
  │   ├── activityLogger.ts          10 KB
  │   └── geolocation.ts             6 KB
  ├── routes/
  │   └── activityLogs.ts            10 KB
  ├── events.ts                      4 KB
  └── main.ts                        2 KB

prisma/             ~3 KB
  └── schema.prisma                  3 KB

Documentation       ~85 KB
  ├── README.md                      30 KB
  ├── SPEC.md                        35 KB
  ├── EXTRACTION_SUMMARY.md          18 KB
  └── DIRECTORY_STRUCTURE.md         2 KB

Config files        ~2 KB
  ├── package.json                   1 KB
  ├── tsconfig.json                  0.5 KB
  ├── .env.example                   0.5 KB
  ├── .gitignore                     0.3 KB
  └── Dockerfile                     0.7 KB
```

## Production Checklist

Before deploying to production:

- [ ] Review and set all environment variables
- [ ] Configure proper JWT_SECRET (min 256 bits)
- [ ] Set up PostgreSQL with proper backup strategy
- [ ] Configure Feature Bus connection
- [ ] Set up monitoring and alerting
- [ ] Configure log aggregation
- [ ] Set up SSL/TLS certificates
- [ ] Review rate limiting settings
- [ ] Test database migrations
- [ ] Perform load testing
- [ ] Set up CI/CD pipeline
- [ ] Document incident response procedures

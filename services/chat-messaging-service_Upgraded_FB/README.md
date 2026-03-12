# Chat Messaging Service (Upgraded with Feature Bus)

**Version**: 1.1.0  
**Status**: ✅ Complete Extraction  
**Complexity**: Very High (5-6 weeks implementation)  

---

## Quick Overview

A production-ready, real-time chat and messaging service with WebSocket support, file uploads, voice transcription, translation, and AI-powered features.

### Key Features

- **Real-time WebSocket messaging** (420-line server)
- **Direct messages** (1-on-1) and **Channels** (group chat)
- **File uploads** with resumable chunks (large files)
- **Voice message transcription** (Groq Whisper API)
- **Multi-language translation** (EN, AR, RU, ZH)
- **Threaded conversations** (message replies)
- **Emoji reactions** with aggregation
- **Presence tracking** (online/offline/away)
- **AI conversation summarization**
- **Message search** and filters
- **Feature Bus integration** (event-driven)
- **Resumable file uploads** for large files
- **Duplicate message detection**
- **Comprehensive API** (24+ endpoints)

---

## Repository Structure

```
chat-messaging-service_Upgraded_FB/
├── SPEC.md                    # 📖 Technical specification (updated v1.1.0)
├── README.md                 # 👋 This file (quick start)
├── .env.example              # 🔧 Environment configuration
├── contracts/                  # 📝 Service contracts
│   ├── api.contract.json     # ✅ API endpoints + schemas (24 endpoints)
│   ├── events.contract.json  # ✅ Event Bus events (10 published, 6 consumed)
│   ├── schema.contract.json  # ✅ Data models
│   ├── dependencies.contract.json # ✅ Dependencies
│   ├── infra.contract.json   # ✅ Infrastructure requirements
│   └── env.contract.json     # ✅ Environment variables
├── src/                      # Source code
│   ├── lib/                  # Library modules
│   ├── routes/               # API route handlers
│   ├── events.ts             # Event definitions
│   ├── main.ts               # Service entry point
│   └── websocket.ts          # WebSocket setup
├── frontend/                 # Frontend components (React)
└── prisma/                   # Database schema
    └── schema.prisma
```

---

## What's New in v1.1.0

### Enhanced API Coverage
- **24 comprehensive endpoints** covering all messaging scenarios
- **Resumable upload support** for large files
- **Advanced search and summarization** capabilities
- **Complete presence management** system
- **Preference management** for user settings

### Improved Feature Bus Integration
- **10 published events** for complete event tracking
- **6 consumed events** for external integrations
- **Real-time presence synchronization** across services
- **Project-based channel automation**

### Enhanced Documentation
- **Updated SPEC.md** with complete API reference
- **Infrastructure requirements** clearly defined
- **WebSocket protocol** fully documented
- **Data models** comprehensively explained

---

## Quick Start

### 1. Read the Complete Specification

**👉 START HERE:** Open `SPEC.md` for the complete technical specification including:

- All 24 API endpoints with detailed descriptions
- WebSocket protocol and event flows
- Feature Bus integration patterns
- Database schema (8 tables)
- Infrastructure requirements
- Configuration options

### 2. Environment Setup

Copy `.env.example` to `.env` and configure:

```bash
# Core settings
PORT=3000
WEBSOCKET_PORT=3001
DATABASE_URL=postgresql://user:password@localhost:5432/chat_db
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secret-jwt-key

# AI features
GROQ_API_KEY=your-groq-api-key

# File storage
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET_NAME=chat-files
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Database Setup

```bash
# Copy schema to prisma/schema.prisma
npx prisma migrate dev --name init
npx prisma generate
```

### 5. Run the Service

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

---

## API Usage Examples

### Send a Direct Message

```bash
curl -X POST http://localhost:3000/api/chat-messaging/messages \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "recipient_id": "user-123",
    "recipient_type": "staff",
    "content": "Hello, how are you?"
  }'
```

### Upload a File

```bash
curl -X POST http://localhost:3000/api/chat-messaging/files/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@/path/to/document.pdf"
```

### Translate a Message

```bash
curl -X POST http://localhost:3000/api/chat-messaging/messages/123/translate \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"target_language": "ar"}'
```

### Generate AI Summary

```bash
curl -X POST http://localhost:3000/api/chat-messaging/summarize \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_type": "channel",
    "conversation_id": "channel-123",
    "summary_length": "moderate",
    "language": "en"
  }'
```

---

## WebSocket Connection

### Connect to WebSocket

```javascript
const ws = new WebSocket('ws://localhost:3001/api/ws/chat?userType=staff');

// After JWT authentication
ws.send(JSON.stringify({
  type: 'typing:start',
  recipient_id: 'user-123'
}));
```

### Listen for Events

```javascript
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  
  switch(data.type) {
    case 'message:new':
      console.log('New message:', data.data);
      break;
    case 'presence:change':
      console.log('User presence changed:', data.data);
      break;
    case 'typing:start':
      console.log('User started typing');
      break;
  }
};
```

---

## Event Integration Guide

### Publishing Events

The service automatically publishes these events to the Feature Bus:

```typescript
// Message events
chat.message_sent
chat.message_edited  
chat.message_deleted

// File events
chat.file_uploaded
chat.voice_message_transcribed

// Channel events
chat.channel_created
chat.user_joined_channel
chat.user_left_channel

// Presence events
chat.presence_updated

// AI events
chat.conversation_summarized
```

### Subscribing to Events

The service listens for these external events:

```typescript
// Authentication events
auth.user_logged_in    // Sets user presence to online
auth.user_logged_out   // Sets user presence to offline

// User events
user.created          // Creates GENERAL_CHAT channel

// Project events
project.created       // Creates project channels
project.staff_assigned // Adds staff to project channels

// Notification events
notification.email_sent // Tracks delivery
```

---

## Configuration Reference

### Core Settings

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | HTTP server port | 3000 |
| `WEBSOCKET_PORT` | WebSocket server port | 3001 |
| `NODE_ENV` | Environment mode | development |
| `DATABASE_URL` | PostgreSQL connection | - |
| `REDIS_URL` | Redis connection | - |
| `JWT_SECRET` | JWT signing key | - |

### Feature Toggles

| Variable | Description | Default |
|----------|-------------|---------|
| `ENABLE_FILE_UPLOADS` | Enable file attachments | true |
| `ENABLE_VOICE_MESSAGES` | Enable voice messages | true |
| `ENABLE_TRANSLATION` | Enable message translation | true |
| `ENABLE_AI_SUMMARIZATION` | Enable AI summaries | true |
| `ENABLE_DUPLICATE_DETECTION` | Prevent duplicate messages | true |

### Limits and Thresholds

| Variable | Description | Default |
|----------|-------------|---------|
| `MAX_MESSAGE_LENGTH` | Max characters per message | 10000 |
| `MAX_FILE_SIZE_MB` | Max file size in MB | 100 |
| `RATE_LIMIT_MESSAGES_PER_MINUTE` | Message rate limit | 100 |
| `RATE_LIMIT_FILES_PER_HOUR` | File upload rate limit | 20 |
| `MAX_CONNECTIONS_PER_USER` | Max WebSocket connections | 5 |

---

## Migration Guide

### From v1.0.0 to v1.1.0

1. **Update environment variables** - Check `.env.example` for new options
2. **Review API changes** - Some endpoints have been restructured
3. **Update Feature Bus configuration** - New events added
4. **Database migration** - Run `npx prisma migrate deploy`

### From Original Case Management System

1. **Generalize domain terms**:
   ```bash
   # Find and replace:
   case_id → project_id
   client_id → user_id
   linked_client_id → linked_user_id
   linked_case_id → linked_project_id
   CASE_EXTERNAL → PROJECT_EXTERNAL
   CASE_INTERNAL → PROJECT_INTERNAL
   ```

2. **Add Feature Bus integration**:
   ```typescript
   // Create src/lib/featureBus.ts
   // Create src/events.ts
   // Update all event publishing/subscribing code
   ```

3. **Update imports and dependencies**:
   ```typescript
   // Replace case-specific imports with generic ones
   import { chatChannels } from '@/lib/chatChannels';
   import { featureBusClient } from '@/lib/featureBus';
   ```

---

## Deployment

### Docker Deployment

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000 3001
CMD ["npm", "start"]
```

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Configure proper `JWT_SECRET`
- [ ] Set up PostgreSQL connection pooling
- [ ] Configure Redis for Feature Bus
- [ ] Set up MinIO/S3 for file storage
- [ ] Configure rate limiting
- [ ] Set up monitoring and logging
- [ ] Configure CORS properly
- [ ] Set up health checks
- [ ] Configure WebSocket load balancing

---

## Monitoring and Health

### Health Check Endpoint

```bash
curl http://localhost:3000/health
```

### Key Metrics to Monitor

- WebSocket connection count
- Message throughput
- File upload success rate
- AI service response times
- Database query performance
- Redis connection health

### Logging

Configure log levels:
```bash
LOG_LEVEL=info  # debug, info, warn, error
ENABLE_REQUEST_LOGGING=true
```

---

## Troubleshooting

### Common Issues

1. **WebSocket connection fails**
   - Check `WEBSOCKET_PORT` is accessible
   - Verify JWT token is valid
   - Check firewall settings

2. **File uploads fail**
   - Verify MinIO/S3 credentials
   - Check `MAX_FILE_SIZE_MB` limit
   - Ensure sufficient disk space

3. **AI features not working**
   - Verify `GROQ_API_KEY` is set
   - Check API rate limits
   - Review AI service logs

4. **Messages not delivering**
   - Check Redis connection for Feature Bus
   - Verify event publishing is working
   - Review WebSocket broadcast logic

---

## Performance Optimization

### Database Optimization
- Index frequently queried columns
- Use connection pooling
- Implement read replicas for scale

### WebSocket Optimization
- Implement connection pooling
- Use Redis for multi-instance state
- Optimize heartbeat intervals

### File Upload Optimization
- Use resumable uploads for large files
- Implement CDN for file delivery
- Compress files when possible

---

## Security Considerations

### Authentication
- All endpoints require JWT authentication
- WebSocket connections are JWT-authenticated
- Rate limiting prevents abuse

### Data Protection
- Messages are soft-deleted only
- File uploads are scanned (implement virus scanning)
- Personal data is encrypted at rest

### Access Control
- Users can only edit/delete their own messages
- Channel access is membership-based
- Presence updates are user-specific

---

## Support and Contributing

### Documentation
- **SPEC.md** - Complete technical specification
- **EXTRACTION_SUMMARY.md** - Original extraction details
- **API Contract** - Auto-generated from source

### Testing
```bash
npm run test                 # Unit tests
npm run test:integration   # Integration tests
npm run test:e2e          # End-to-end tests
```

### Contributing
1. Follow TypeScript best practices
2. Add tests for new features
3. Update documentation
4. Follow event-driven patterns

---

## License

[Your License Here]

---

## Changelog

### v1.1.0 (2026-01-15)
- ✅ Updated to version 1.1.0
- ✅ Added comprehensive API documentation (24 endpoints)
- ✅ Enhanced Feature Bus integration
- ✅ Added infrastructure requirements
- ✅ Updated WebSocket protocol documentation
- ✅ Added configuration reference
- ✅ Added migration guide
- ✅ Added deployment instructions

### v1.0.0 (2026-01-15)
- ✅ Initial service extraction
- ✅ Basic messaging functionality
- ✅ File upload support
- ✅ Voice transcription
- ✅ Multi-language translation
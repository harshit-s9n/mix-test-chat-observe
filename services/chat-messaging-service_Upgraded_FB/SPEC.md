# Chat Messaging Service - Technical Specification

**Version**: 1.1.0  
**Service ID**: `chat-messaging-service`  
**Last Updated**: 2026-01-15  

---

## Overview

### Purpose
Real-time chat and messaging service with WebSocket support, file attachments, voice message transcription, multi-language translation, and AI-powered conversation summarization.

### Key Features
- **Real-time Messaging**: WebSocket server for instant message delivery
- **Dual Communication Modes**: Direct messages (1-on-1) and Channels (group conversations)
- **Rich Media Support**: Text, files (any type), voice messages with transcription
- **Multi-language Translation**: EN, AR, RU, ZH with Groq API
- **Voice Transcription**: Groq Whisper API integration
- **Presence Tracking**: Online/offline/away status with heartbeat
- **Message Features**: Edit/delete, threaded replies, emoji reactions, read receipts
- **AI Summarization**: Brief/moderate/detailed conversation summaries
- **Duplicate Detection**: Prevent duplicate message sending
- **Resumable Uploads**: Chunked file uploads for large files (>5MB)

### Technology Stack
- **Runtime**: Node.js 20+, TypeScript 5+
- **Framework**: Express 4.x for HTTP, ws library for WebSocket
- **Database**: PostgreSQL 15+ with Prisma ORM
- **Storage**: MinIO/S3 for file attachments
- **Cache**: Redis for Feature Bus and WebSocket state
- **External APIs**: Groq API (transcription, translation, summarization)
- **Events**: Feature Bus (Redis/Kafka/RabbitMQ)

---

## Architecture

### High-Level Architecture
```
┌─────────────────────────────────────────────────────────┐
│                  Chat Messaging Service                │
├─────────────────────────────────────────────────────────┤
│  WebSocket Server (ws://host:3001/api/ws/chat)          │
│  ├─ Connection Management (JWT auth)                    │
│  ├─ Presence Tracking (heartbeat)                       │
│  ├─ Real-time Broadcasting (message:new, etc.)          │
│  └─ Typing Indicators                                   │
├─────────────────────────────────────────────────────────┤
│  HTTP API (REST)                                         │
│  ├─ Messages (CRUD, translate, replies)                 │
│  ├─ Channels (CRUD, members)                            │
│  ├─ Files (upload, download, transcribe)                │
│  ├─ Resumable Uploads (chunks)                          │
│  ├─ Reactions (add/remove)                              │
│  ├─ Presence (update/query)                             │
│  ├─ Conversations (list, unread count)                  │
│  ├─ Search & Summarization                              │
│  └─ Preferences (language, duplicate detection)         │
├─────────────────────────────────────────────────────────┤
│  Business Logic                                          │
│  ├─ Channel Management (auto-create, categories)        │
│  ├─ Message Translation (Groq API)                      │
│  ├─ Voice Transcription (Groq Whisper)                  │
│  ├─ Duplicate Detection (similarity check)              │
│  └─ Conversation Summarization (AI)                     │
├─────────────────────────────────────────────────────────┤
│  Data Layer (PostgreSQL)                                │
│  ├─ direct_messages (8 columns incl. translations)      │
│  ├─ channels (categories, linked entities)              │
│  ├─ channel_messages                                    │
│  ├─ channel_members (roles)                             │
│  ├─ message_attachments (with transcription)            │
│  ├─ message_reactions (emoji)                           │
│  ├─ user_presence (online/offline/away)                 │
│  └─ chat_preferences (language, duplicate mode)         │
└─────────────────────────────────────────────────────────┘
```

---

## API Specification

### Base URL
`/api/chat-messaging`

### Authentication
- **WebSocket**: JWT in cookie or query parameter
- **HTTP**: JWT Bearer token in Authorization header

### Message Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | /messages | Send a direct message | Required |
| GET | /messages | Get messages in a conversation | Required |
| GET | /messages/{messageId} | Get a specific message | Required |
| PUT | /messages/{messageId} | Edit a message (sender only) | Required |
| DELETE | /messages/{messageId} | Delete a message (soft delete, sender only) | Required |
| POST | /messages/{messageId}/translate | Translate a message to a specific language | Required |
| GET | /messages/{messageId}/replies | Get thread replies for a message | Required |
| POST | /messages/{messageId}/replies | Reply to a message (thread) | Required |

### Reaction Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | /reactions | Add a reaction to a message | Required |
| DELETE | /reactions | Remove a reaction from a message | Required |

### File Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | /files/upload | Upload a file attachment (direct upload) | Required |
| GET | /files/{fileId} | Download/stream a file | Required |
| POST | /files/{fileId}/transcribe | Transcribe an audio file (voice message) | Required |
| POST | /files/{fileId}/translate | Translate transcription of an audio file | Required |

### Resumable Upload Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | /resumable-uploads | Initialize a resumable upload session | Required |
| POST | /resumable-uploads/{uploadId}/chunks/{chunkIndex} | Upload a chunk in a resumable upload | Required |
| POST | /resumable-uploads/{uploadId}/complete | Complete a resumable upload | Required |

### Conversation Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | /conversations | List all conversations for current user | Required |
| GET | /presence | Get current user's presence | Required |
| PUT | /presence | Update user presence status | Required |
| GET | /client-channels | List channels organized by client/user | Required |
| GET | /search | Search messages | Required |
| POST | /summarize | Generate AI summary of conversation | Required |
| GET | /preferences | Get user's chat preferences | Required |
| PUT | /preferences | Update user's chat preferences | Required |

---

## WebSocket Protocol

### Connection URL
`ws://host:3001/api/ws/chat`

### Authentication
JWT in cookie or query parameter

### Events

#### Client → Server
- `ping` - Heartbeat
- `typing:start` - User started typing
- `typing:stop` - User stopped typing

#### Server → Client
- `connection` - Connection established
- `pong` - Heartbeat response
- `message:new` - New message received
- `message:edit` - Message edited
- `message:delete` - Message deleted
- `message:reaction` - Reaction added/removed
- `presence:change` - User status changed
- `typing:start` / `typing:stop` - Typing indicators

---

## Feature Bus Integration

### Published Events
Based on source code analysis, the service publishes these events:

1. `chat.message_sent` - When a new message is sent
2. `chat.message_edited` - When a message is edited
3. `chat.message_deleted` - When a message is deleted
4. `chat.file_uploaded` - When a file is uploaded
5. `chat.voice_message_transcribed` - When voice transcription completes
6. `chat.channel_created` - When a new channel is created
7. `chat.user_joined_channel` - When user joins a channel
8. `chat.user_left_channel` - When user leaves a channel
9. `chat.presence_updated` - When user presence changes
10. `chat.conversation_summarized` - When AI summary is generated

### Consumed Events
The service subscribes to these external events:

1. `auth.user_logged_in` - Update presence to online
2. `auth.user_logged_out` - Update presence to offline
3. `user.created` - Create GENERAL_CHAT channel
4. `project.created` - Create PROJECT_EXTERNAL and PROJECT_INTERNAL channels
5. `project.staff_assigned` - Add staff to project channels
6. `notification.email_sent` - Track notification delivery

---

## Data Models

### Database Schema

The service uses 8 PostgreSQL tables:

1. **direct_messages** - One-on-one messages with translation support
2. **channels** - Group conversation channels with categories
3. **channel_messages** - Messages within channels
4. **channel_members** - Channel membership and roles
5. **message_attachments** - File attachments with voice transcription
6. **message_reactions** - Emoji reactions on messages
7. **user_presence** - Online/offline/away status tracking
8. **chat_preferences** - User-specific chat settings

### Key Relationships
- Messages can have threaded replies via `parent_message_id`
- Attachments support voice transcription and translation
- Channels have different categories (STANDARD, GENERAL_CHAT, PROJECT_EXTERNAL, PROJECT_INTERNAL)
- Presence tracking uses heartbeat mechanism

---

## Dependencies

### Runtime Dependencies
- Node.js 20+ with TypeScript 5+
- Express 4.x for HTTP server
- ws library for WebSocket support
- PostgreSQL 15+ with Prisma ORM
- Redis for caching and Feature Bus
- MinIO/S3 for file storage

### External Services
- Groq API for transcription, translation, and AI summarization
- Feature Bus (Redis/Kafka/RabbitMQ) for event-driven architecture

---

## Infrastructure Requirements

### Compute
- CPU: 2+ cores recommended
- Memory: 4GB+ RAM
- Replicas: 1+ (supports horizontal scaling)

### Networking
- HTTP: Port 3000 (configurable via PORT env var)
- WebSocket: Port 3001 (configurable via WEBSOCKET_PORT env var)
- Protocol: HTTP/WebSocket with JWT authentication

### Storage
- PostgreSQL for persistent data
- Redis for caching and real-time state
- MinIO/S3 for file attachments

---

## Configuration

### Environment Variables
See `.env.example` for complete configuration options.

Key variables:
- `PORT` - Server listen port (default: 3000)
- `WEBSOCKET_PORT` - WebSocket port (default: 3001)
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `JWT_SECRET` - JWT signing secret
- `GROQ_API_KEY` - Groq API key for AI features

---

## Version History

### v1.1.0 (Current)
- Added comprehensive API endpoint documentation
- Updated Feature Bus integration with published/consumed events
- Enhanced WebSocket protocol documentation
- Added infrastructure requirements
- Updated dependencies section

### v1.0.0
- Initial service extraction
- Basic messaging functionality
- File upload support
- Voice transcription
- Multi-language translation
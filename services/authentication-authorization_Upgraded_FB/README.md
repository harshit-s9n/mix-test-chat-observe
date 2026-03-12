# Authentication & Authorization Service

Secure authentication and authorization service with OAuth, RBAC, and session management.

## Overview

This service provides comprehensive authentication and authorization capabilities for modern web applications. It supports multiple authentication methods including email/password, OAuth providers (Google, GitHub, GitLab, Gitea), and magic link authentication.

## Features

- **Multi-Provider Authentication**: Email/password, Google, GitHub, GitLab, Gitea OAuth
- **Magic Link Authentication**: Passwordless authentication via email
- **Role-Based Access Control (RBAC)**: Flexible permission system
- **Session Management**: Redis-based session handling
- **Password Management**: Secure password reset and change functionality
- **Security**: JWT tokens, CSRF protection, rate limiting
- **Email Availability Check**: Verify if email is available for registration
- **CSRF Protection**: Built-in CSRF token generation and validation

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- RabbitMQ 3.9+

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd authentication-authorization

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration
```

## Configuration

Copy `.env.example` to `.env` and configure the following:

```bash
# Database
POSTGRES_USER=auth_user
POSTGRES_PASSWORD=secure_password
POSTGRES_DB=auth_service

# JWT Configuration
JWT_SECRET=your-jwt-secret
JWT_REFRESH_SECRET=your-refresh-secret
JWT_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# OAuth Providers
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
GITHUB_ORGANIZATION_ID=your-github-org-id

GITLAB_CLIENT_ID=your-gitlab-client-id
GITLAB_CLIENT_SECRET=your-gitlab-client-secret
GITLAB_HOST=https://gitlab.com

GITEA_CLIENT_ID=your-gitea-client-id
GITEA_CLIENT_SECRET=your-gitea-client-secret
GITEA_HOST=https://gitea.example.com

# Redis
REDIS_URL=redis://localhost:6379

# RabbitMQ
RABBITMQ_URL=amqp://localhost:5672
RABBITMQ_USER=guest
RABBITMQ_PASSWORD=guest
RABBITMQ_VHOST=/

# AWS Configuration
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_S3_BUCKET_NAME=your-s3-bucket

# Email Configuration
EMAIL_HOST=smtp.gmail.com
ENABLE_EMAIL_PASSWORD=1

# Feature Flags
ENABLE_MAGIC_LINK_LOGIN=1
ENABLE_SIGNUP=1

# File Upload
FILE_SIZE_LIMIT=10485760

# Server Configuration
LISTEN_HTTP_PORT=8000
LISTEN_HTTPS_PORT=8443

# Vite Configuration
VITE_API_BASE_URL=http://localhost:8000
VITE_ADMIN_BASE_URL=http://localhost:3001
VITE_ADMIN_BASE_PATH=/god-mode
VITE_LIVE_BASE_URL=http://localhost:3100
VITE_LIVE_BASE_PATH=/live
VITE_SPACE_BASE_URL=http://localhost:3002
VITE_SPACE_BASE_PATH=/spaces
VITE_WEB_BASE_URL=http://localhost:3000
```

## Running the Service

```bash
# Development
npm run dev

# Production
npm run build
npm start

# With Docker
docker-compose up
```

## API Usage

### Authentication

#### Login with Email/Password
```bash
curl -X POST http://localhost:8000/api/authentication-authorization/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'
```

#### OAuth Login
```bash
# Google OAuth
curl -X GET http://localhost:8000/api/authentication-authorization/google

# GitHub OAuth
curl -X GET http://localhost:8000/api/authentication-authorization/github
```

#### Magic Link
```bash
# Generate magic link
curl -X POST http://localhost:8000/api/authentication-authorization/magic-generate \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com"}'

# Sign in with magic link
curl -X POST http://localhost:8000/api/authentication-authorization/magic-sign-in \
  -H "Content-Type: application/json" \
  -d '{"token": "magic-token"}'
```

#### Email Availability Check
```bash
# Check if email is available
curl -X POST http://localhost:8000/api/authentication-authorization/email-check \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com"}'
```

#### Get CSRF Token
```bash
# Get CSRF token for forms
curl -X GET http://localhost:8000/api/authentication-authorization/get-csrf-token
```

### Authorization

#### Check Permission
```bash
curl -X POST http://localhost:8000/api/authentication-authorization/permissions/check \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"resource": "posts", "action": "create"}'
```

#### Get User Permissions
```bash
curl -X GET http://localhost:8000/api/authentication-authorization/permissions/me \
  -H "Authorization: Bearer <token>"
```

#### Get Permission Matrix
```bash
curl -X GET http://localhost:8000/api/authentication-authorization/permissions/matrix-roles \
  -H "Authorization: Bearer <token>"
```

#### Get All Roles
```bash
curl -X GET http://localhost:8000/api/authentication-authorization/roles \
  -H "Authorization: Bearer <token>"
```

## Event Integration

This service publishes events to the central event bus for downstream consumers:

- `user.login.success` - User logged in successfully
- `user.login.failed` - User login failed
- `user.logout` - User logged out
- `user.password.reset.requested` - Password reset requested
- `user.password.reset.completed` - Password reset completed
- `user.password.changed` - Password changed
- `user.session.created` - Session created
- `user.session.destroyed` - Session destroyed

## Environment Variables

See `.env.example` for a complete list of environment variables.

## Development

```bash
# Run tests
npm test

# Run linting
npm run lint

# Run type checking
npm run type-check
```

## Deployment

```bash
# Build for production
npm run build

# Start production server
npm start
```

## Security

- JWT tokens with configurable expiry
- CSRF protection on state-changing operations
- Rate limiting on authentication endpoints
- Secure password hashing (bcrypt)
- OAuth 2.0 compliance

## Migration Guide

### From Version 0.2.0 to 0.3.0

1. **New Environment Variables**: Add the following to your `.env` file:
   - `ENABLE_EMAIL_PASSWORD` - Enable email/password authentication
   - `ENABLE_MAGIC_LINK_LOGIN` - Enable magic link authentication (default: 1)
   - `ENABLE_SIGNUP` - Enable user registration (default: 1)
   - `FILE_SIZE_LIMIT` - Maximum file upload size
   - `VITE_*` variables for frontend integration

2. **New API Endpoints**: The following endpoints have been added:
   - `POST /auth/change-password` - Change password (requires authentication)
   - `POST /email-check` - Check email availability
   - `GET /get-csrf-token` - Get CSRF token
   - `GET /permissions/matrix-roles` - Get permission matrix
   - `GET /roles` - Get all roles

3. **Enhanced OAuth**: GitLab and Gitea OAuth providers are now supported

4. **Infrastructure**: No changes to minimum infrastructure requirements

## License

MIT
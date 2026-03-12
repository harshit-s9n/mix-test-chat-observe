# Authentication & Authorization Service - Specification

**Version:** 0.3.0  
**Type:** Microservice  
**Pattern:** Domain Service  

## Overview

Authentication and authorization service providing secure user authentication, role-based access control (RBAC), and session management.

## Purpose

This service handles user authentication, authorization, and session management for the platform. It provides secure login/logout functionality, password management, OAuth integration, and role-based permissions.

## Key Features

| Feature | Description |
|---------|-------------|
| Authentication | Email/password, OAuth (Google, GitHub, GitLab, Gitea), Magic Link |
| Authorization | Role-based access control (RBAC) with permissions matrix |
| Session Management | Redis-based session handling with configurable timeouts |
| Password Management | Forgot password, reset password, change password |
| Security | JWT tokens, CSRF protection, rate limiting |

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /auth/login | Authenticate user with email/password |
| POST | /auth/logout | Logout user |
| POST | /auth/refresh | Refresh access token |
| POST | /auth/forgot-password | Request password reset |
| POST | /auth/reset-password | Reset password |
| POST | /auth/change-password | Change password [auth: required] |
| GET | /auth/me | Get current user [auth: required] |
| POST | /magic-generate | Generate magic sign-in link |
| POST | /magic-sign-in | Sign in with magic link |
| POST | /magic-sign-up | Sign up with magic link |
| GET | /google | Google OAuth initiation |
| GET | /google/callback | Google OAuth callback |
| GET | /github | GitHub OAuth initiation |
| GET | /github/callback | GitHub OAuth callback |
| GET | /gitlab | GitLab OAuth initiation |
| GET | /gitlab/callback | GitLab OAuth callback |
| GET | /gitea | Gitea OAuth initiation |
| GET | /gitea/callback | Gitea OAuth callback |
| POST | /email-check | Check email availability |
| GET | /get-csrf-token | Get CSRF token |
| POST | /permissions/check | Check permission [auth: required] |
| GET | /permissions/me | Get user permissions [auth: required] |
| GET | /permissions/matrix-roles | Get permission matrix [auth: required] |
| GET | /roles | Get all roles [auth: required] |
| GET | /health | Health check |

## Events Published

| Event | Description | Payload |
|-------|-------------|---------|
| user.login.success | User logged in successfully | { userId, email, roleId, ipAddress, userAgent } |
| user.login.failed | User login failed | { email, reason, ipAddress, userAgent } |
| user.logout | User logged out | { userId, ipAddress, userAgent } |
| user.password.reset.requested | Password reset requested | { userId, email, resetToken, expiresAt } |
| user.password.reset.completed | Password reset completed | { userId, email } |
| user.password.changed | Password changed | { userId } |
| user.session.created | Session created | { sessionId, userId, userType, roleId } |
| user.session.destroyed | Session destroyed | { sessionId, userId, reason } |

## Events Subscribed

None

## Database Tables

To be defined based on implementation

## Usage Examples

### Authentication
```bash
# Login with email/password
curl -X POST http://localhost:8000/api/authentication-authorization/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'

# Get current user
curl -X GET http://localhost:8000/api/authentication-authorization/auth/me \
  -H "Authorization: Bearer <token>"
```

### Authorization
```bash
# Check permission
curl -X POST http://localhost:8000/api/authentication-authorization/permissions/check \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"resource": "posts", "action": "create"}'

# Get user permissions
curl -X GET http://localhost:8000/api/authentication-authorization/permissions/me \
  -H "Authorization: Bearer <token>"
```

## Dependencies

- featureBus
- activityLogger

## Infrastructure Requirements

- Compute: 1 vCPU minimum, 512MB memory minimum, 1 replica minimum
- Database: PostgreSQL for user data
- Cache: Redis for session management
- Message Queue: RabbitMQ for event publishing

## Security Considerations

- JWT tokens with configurable expiry
- CSRF protection on state-changing operations
- Rate limiting on authentication endpoints
- Secure password hashing (bcrypt)
- OAuth 2.0 compliance

## Version History

- 0.3.0 - Current version with enhanced OAuth and magic link support
- 0.2.0 - Previous version with basic authentication features
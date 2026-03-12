# Uptime_Monitoring_Service — Technical Specification

**Version**: 1.0.0
**Description**: Monitors service uptime, availability, and sends uptime alerts

## API Endpoints

| Method | Path | Summary |
|--------|------|---------|
| GET | organizations/<slug:organization_slug>/heartbeat_check/<uuid:endpoint_id>/ | GET organizations/<slug:organization_slug>/heartbeat_check/<uuid:endpoint_id>/ |

## Event Bus Integration

### Published Events

- **perform_checks**: Published: perform_checks
- **send_monitor_notification**: Published: send_monitor_notification

## Data Models

### MonitorViewSet

| Field | Type | Required |
|-------|------|----------|
| try | string | Yes |

## Infrastructure Requirements

- **Compute**: CPU=?, Memory=?
- **Networking**: Port=8080, Protocol=HTTP
- **Database**: PostgreSQL — ?
- **Database**: Redis — ?

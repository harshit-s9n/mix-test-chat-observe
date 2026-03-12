# Uptime_Monitoring_Service

Monitors service uptime, availability, and sends uptime alerts

## Prerequisites

- Node.js (see package.json / pyproject.toml for version)
- Feature Bus runtime (`@sekondbrainailabs/feature-bus`)

## Installation

```bash
npm install
```

## Configuration

Copy `.env.example` to `.env` and fill in the required values.

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server listen port |

## Running

```bash
npm start
```

## Event Integration

This service integrates with the Feature Bus for event-driven communication.
See `src/featureBus.module.ts` for the event wiring configuration.

**Published Events:**
- `perform_checks`
- `send_monitor_notification`

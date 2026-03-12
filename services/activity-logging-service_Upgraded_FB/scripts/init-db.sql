-- Activity Logging Service - Database Initialization Script
-- This script sets up the PostgreSQL database with required extensions

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable trigram similarity for better text search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Set timezone
SET timezone = 'UTC';

-- Grant permissions (optional - uncomment if needed)
-- GRANT ALL PRIVILEGES ON DATABASE activity_logging TO activity_user;

-- Log initialization
SELECT 'Activity Logging Database Initialized' AS status,
       version() AS postgres_version,
       current_timestamp AS initialized_at;

#!/bin/bash

# Activity Logging Service - Setup Script
# This script helps you get started quickly

set -e

echo "=========================================="
echo "Activity Logging Service - Setup"
echo "=========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed${NC}"
    echo "Please install Node.js 18+ from https://nodejs.org"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}Error: Node.js version must be 18 or higher${NC}"
    echo "Current version: $(node -v)"
    exit 1
fi

echo -e "${GREEN}✓ Node.js $(node -v) detected${NC}"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}Error: npm is not installed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ npm $(npm -v) detected${NC}"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${YELLOW}Warning: Docker is not installed${NC}"
    echo "Docker is optional but recommended for running PostgreSQL and RabbitMQ"
else
    echo -e "${GREEN}✓ Docker $(docker -v | awk '{print $3}' | tr -d ',') detected${NC}"
fi

echo ""
echo "=========================================="
echo "Step 1: Installing dependencies"
echo "=========================================="
npm install

echo ""
echo "=========================================="
echo "Step 2: Setting up environment"
echo "=========================================="

if [ ! -f .env ]; then
    echo "Creating .env file from template..."
    cp .env.example .env
    echo -e "${GREEN}✓ .env file created${NC}"
    echo -e "${YELLOW}⚠ Please edit .env and configure your settings${NC}"
else
    echo -e "${YELLOW}⚠ .env file already exists (skipping)${NC}"
fi

echo ""
echo "=========================================="
echo "Step 3: Database setup"
echo "=========================================="

# Check if DATABASE_URL is set
if grep -q "DATABASE_URL=postgresql://username:password@localhost:5432/activity_logging" .env; then
    echo -e "${YELLOW}⚠ DATABASE_URL not configured in .env${NC}"
    echo ""
    echo "You have two options:"
    echo ""
    echo "Option A: Use Docker Compose (recommended for development)"
    echo "  $ docker-compose up -d postgres"
    echo "  $ npm run prisma:migrate"
    echo ""
    echo "Option B: Use your own PostgreSQL"
    echo "  1. Edit .env and set DATABASE_URL"
    echo "  2. Run: npm run prisma:migrate"
    echo ""
else
    echo "Generating Prisma client..."
    npm run prisma:generate
    echo -e "${GREEN}✓ Prisma client generated${NC}"

    echo ""
    echo "Would you like to run database migrations now? (y/n)"
    read -r response
    if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
        npm run prisma:migrate
        echo -e "${GREEN}✓ Database migrations completed${NC}"
    else
        echo -e "${YELLOW}⚠ Skipped database migrations. Run 'npm run prisma:migrate' when ready.${NC}"
    fi
fi

echo ""
echo "=========================================="
echo "Setup Complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Configure your environment:"
echo "   $ vi .env"
echo ""
echo "2. Start all services with Docker Compose:"
echo "   $ docker-compose up -d"
echo ""
echo "3. Or start just the API server:"
echo "   $ npm run dev"
echo ""
echo "4. Check service health:"
echo "   $ curl http://localhost:3000/api/v1/health"
echo ""
echo "5. View logs:"
echo "   $ docker-compose logs -f activity-logging"
echo ""
echo "For more information, see README.md"
echo ""

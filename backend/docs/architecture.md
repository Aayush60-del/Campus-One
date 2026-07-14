# CampusOne Backend Architecture

CampusOne backend starts as a production-grade modular monolith using NestJS, Prisma, PostgreSQL, Redis, and clean module boundaries.

Phase 0 includes only foundation infrastructure:

- Configuration validation
- Database connection foundation
- Redis connection foundation
- Global response format
- Global error handling
- Request ID middleware
- Pino logging
- Swagger setup
- Health checks
- Docker and CI foundation

Feature modules begin from Phase 1 onward.

Phase 7 adds notification infrastructure with in-app notifications, BullMQ-based delivery tracking, Resend email, and Firebase Cloud Messaging adapters.

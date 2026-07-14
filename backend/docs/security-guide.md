# Security Guide

Phase 0 security foundation:

- Helmet security headers
- Strict CORS configuration from environment variables
- Request body size limits
- Global DTO validation
- Whitelist and reject unknown DTO fields
- Standard error response
- No stack traces leaked in production
- Request ID tracking
- Structured logs with sensitive headers redacted

Auth, token rotation, RBAC, and audit logging begin in Phase 1.

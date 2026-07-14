# CampusOne Final Production Checklist

## Build

- [ ] `npm ci` passes.
- [ ] `npm run prisma:generate` passes.
- [ ] `npm run lint` passes.
- [ ] `npm run format:check` passes.
- [ ] `npm run test -- --runInBand` passes.
- [ ] `npm run test:e2e -- --runInBand` passes.
- [ ] `npm run build` passes.
- [ ] Docker image builds successfully.

## Environment

- [ ] `NODE_ENV=production`.
- [ ] Swagger disabled or protected.
- [ ] CORS restricted to real frontend domains.
- [ ] JWT secrets are unique, random, and at least 32 characters.
- [ ] Database URL uses managed PostgreSQL.
- [ ] Redis uses authentication in production.
- [ ] Cloudinary, Resend, and Firebase keys are configured through platform secrets.

## Database

- [ ] Prisma migrations deployed with `npm run prisma:deploy`.
- [ ] Seed executed for roles and permissions.
- [ ] Backups enabled on managed PostgreSQL.
- [ ] Connection pooling configured if traffic increases.

## Runtime

- [ ] `/api/v1/health/liveness` responds.
- [ ] `/api/v1/health/readiness` validates Postgres and Redis.
- [ ] Logs are structured and request IDs are visible.
- [ ] Error tracking is connected before public launch.
- [ ] Queue workers run in the API process for MVP or are separated for scale.

## Security

- [ ] Helmet enabled.
- [ ] Rate limiting enabled.
- [ ] Passwords hashed with Argon2id.
- [ ] Refresh token rotation enabled.
- [ ] Audit logs enabled for sensitive actions.
- [ ] Admin endpoints protected by permissions.
- [ ] Upload size/type validation enabled.

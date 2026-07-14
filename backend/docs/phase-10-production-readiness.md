# Phase 10: Production Readiness

Phase 10 hardens the CampusOne backend for deployment and operational handoff.

## Added

- Hardened multi-stage Dockerfile with non-root runtime user and `dumb-init`.
- `.dockerignore` to keep images small and avoid leaking local files.
- `docker-compose.prod.yml` for production-like local validation.
- Railway deployment config.
- Render deployment blueprint.
- Kubernetes-ready base manifests.
- Production environment validation script.
- Smoke test script for health/readiness endpoints.
- Production GitHub Actions workflow.
- Final production checklist.

## Commands

```bash
npm run ci:verify
npm run check:prod-env
npm run smoke:test
npm run deploy:migrate
docker build -t campusone-api:latest .
docker compose -f docker-compose.prod.yml up --build
```

## Production Rule

Never deploy without:

1. `npm run ci:verify` passing.
2. `npm run prisma:deploy` completing successfully.
3. `/api/v1/health/readiness` returning healthy database and Redis checks.
4. Strong production secrets configured outside source control.

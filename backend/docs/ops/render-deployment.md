# Render Deployment Guide

1. Create a new Render Blueprint from `render.yaml` or create a Web Service manually.
2. Select Docker runtime.
3. Add managed PostgreSQL and Redis.
4. Add production environment variables from `.env.example`.
5. Set `SWAGGER_ENABLED=false`.
6. Configure health check path:

```txt
/api/v1/health/readiness
```

7. Deploy and then run:

```bash
npm run prisma:deploy
npx prisma db seed
```

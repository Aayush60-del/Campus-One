# Railway Deployment Guide

1. Create a Railway project.
2. Add PostgreSQL and Redis services.
3. Connect the GitHub repository.
4. Ensure Railway uses the Dockerfile builder.
5. Add all `.env.example` variables as Railway secrets.
6. Set `SWAGGER_ENABLED=false` in production.
7. Run migrations after deploy:

```bash
npm run prisma:deploy
npx prisma db seed
```

Health check path:

```txt
/api/v1/health/readiness
```

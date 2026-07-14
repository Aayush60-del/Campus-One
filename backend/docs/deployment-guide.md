# Deployment Guide

## Local Docker

```bash
cp .env.example .env
docker compose up --build
```

## Production Notes

- Use managed PostgreSQL.
- Use managed Redis.
- Store secrets in the platform environment manager.
- Keep `SWAGGER_ENABLED=false` in production unless docs are protected.
- Run Prisma migrations before starting production containers when feature models are added.

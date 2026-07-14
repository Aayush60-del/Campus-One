# API Guide

Base path:

```txt
/api/v1
```

Swagger path:

```txt
/api/docs
```

Phase 0 endpoints:

```txt
GET /api/v1/health
GET /api/v1/health/liveness
GET /api/v1/health/readiness
```

All successful responses are wrapped in the standard API envelope. All errors are returned through the global exception filter.

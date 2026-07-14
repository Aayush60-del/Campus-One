# Phase 9: Admin, Reports, and Analytics

Phase 9 adds operational controls for the CampusOne MVP.

## Scope

- Admin dashboard metrics.
- Admin user listing.
- Audit log listing.
- Content moderation for lost/found, marketplace, events, and messages.
- Reports controller for moderation queues.
- Report status workflow: pending, reviewing, resolved, rejected.
- Analytics endpoints for overview, users, events, marketplace, and lost/found.

## Endpoints

```txt
GET   /api/v1/admin/dashboard
GET   /api/v1/admin/users
GET   /api/v1/admin/audit-logs
PATCH /api/v1/admin/content/:targetType/:id/moderate

GET   /api/v1/reports
GET   /api/v1/reports/:id
PATCH /api/v1/reports/:id/status

GET   /api/v1/analytics/overview
GET   /api/v1/analytics/users
GET   /api/v1/analytics/events
GET   /api/v1/analytics/marketplace
GET   /api/v1/analytics/lost-found
```

## Security

Admin and analytics endpoints require JWT plus permission guards. Super Admin automatically passes permission checks through the existing RBAC guard.

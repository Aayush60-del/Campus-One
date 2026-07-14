# Phase 8: Search Module

Phase 8 adds a production-safe search boundary without coupling controllers to feature repositories.

## Scope

- Global search: users, events, marketplace listings, lost/found posts.
- Scoped search endpoints for each supported domain.
- SearchService abstraction so PostgreSQL search can later be replaced by Elasticsearch, Meilisearch, or Typesense.
- DTO validation for query length, scopes, sort, and limits.
- Swagger-documented endpoints.
- Unit tests for global and scoped search behavior.

## Endpoints

```txt
GET /api/v1/search?q=hackathon
GET /api/v1/search/users?q=ayush
GET /api/v1/search/events?q=tech
GET /api/v1/search/marketplace?q=book
GET /api/v1/search/lost-found?q=id-card
```

## Architecture

```txt
SearchController -> SearchService -> SearchRepository -> Prisma/PostgreSQL
```

The repository maps database rows to common `SearchResultItem` objects. The service groups results and controls limits.

## Future Upgrade Path

Replace `SearchRepository` with a provider that writes to and reads from Elasticsearch, Meilisearch, Typesense, or OpenSearch. Controllers and clients do not need to change.

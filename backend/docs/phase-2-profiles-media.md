# Phase 2 — Profiles + Media

Phase 2 adds student profile management and authenticated image uploads through Cloudinary. The scope remains limited to Profiles, Media, and Storage infrastructure. Lost & Found, Marketplace, Events, Chat, and Notifications are intentionally not implemented yet.

## Modules Added

- `ProfilesModule`
- `MediaModule`
- `StorageModule`
- `CloudinaryService`

## Database Additions

### Profile

Stores student-specific profile information.

Important fields:

- `userId`
- `collegeName`
- `universityName`
- `campusName`
- `department`
- `course`
- `branch`
- `year`
- `semester`
- `rollNumber`
- `graduationYear`
- `bio`
- `skills`
- `interests`
- `socialLinks`
- `visibility`
- `avatarMediaId`

### Media

Stores Cloudinary metadata for uploaded images.

Important fields:

- `uploadedById`
- `ownerType`
- `ownerId`
- `status`
- `url`
- `secureUrl`
- `publicId`
- `resourceType`
- `mimeType`
- `sizeBytes`
- `width`
- `height`
- `checksum`

## API Endpoints

### Profiles

| Method | Endpoint                     | Auth | Purpose                                    |
| ------ | ---------------------------- | ---: | ------------------------------------------ |
| GET    | `/api/v1/profiles/me`        |  Yes | Get or create authenticated user's profile |
| PATCH  | `/api/v1/profiles/me`        |  Yes | Update authenticated user's profile        |
| POST   | `/api/v1/profiles/me/avatar` |  Yes | Upload and attach profile avatar           |
| DELETE | `/api/v1/profiles/me/avatar` |  Yes | Detach avatar from profile                 |
| GET    | `/api/v1/profiles/:id`       |   No | Get public profile by user ID              |

### Media

| Method | Endpoint               | Auth | Purpose                        |
| ------ | ---------------------- | ---: | ------------------------------ |
| POST   | `/api/v1/media/upload` |  Yes | Upload an authenticated image  |
| GET    | `/api/v1/media/:id`    |  Yes | Get active media metadata      |
| DELETE | `/api/v1/media/:id`    |  Yes | Soft delete own uploaded media |

## Upload Rules

- Supported types: JPEG, PNG, WebP.
- Default max size: 5 MB.
- Media records are soft-deletable.
- Cloudinary `publicId` is stored for provider cleanup.
- File checksums are stored for future duplicate detection.
- Avatar uploads are automatically owned by the user's profile.

## Security

- All write endpoints require JWT auth.
- Media can only be deleted by its uploader.
- Avatar upload creates/uses the authenticated user's own profile.
- Public profile responses hide sensitive fields such as roll number and social links.
- Uploads validate MIME type and size before Cloudinary storage.
- Cloudinary secrets are environment-only and never hardcoded.

## Environment Variables

```env
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=campusone
MAX_IMAGE_UPLOAD_SIZE_BYTES=5242880
```

## Checks

Run:

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npm run lint
npm run format:check
npm run test
npm run test:e2e
npm run build
```

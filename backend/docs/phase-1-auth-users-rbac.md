# Phase 1: Authentication, Users, and RBAC

Phase 1 adds the first real application layer on top of the Phase 0 foundation.

## Scope

Implemented:

- Email/password registration
- Argon2id password hashing
- Login
- Google OAuth ID token login
- JWT access tokens
- Refresh token rotation
- Refresh token reuse detection
- Secure logout
- Logout from all sessions
- Session listing and session revocation
- Email verification token flow
- Email OTP send/verify flow
- Forgot password and reset password token flow
- Users module
- RBAC roles and permissions
- Role and permission guards
- Audit logging for security-sensitive auth/user actions

Not implemented in this phase:

- Profiles
- Marketplace
- Lost & Found
- Events
- Chat
- Notifications queue
- Real Resend provider wiring

## Database Models

Phase 1 adds these Prisma models:

- User
- Role
- Permission
- UserRole
- RolePermission
- RefreshToken
- VerificationToken
- OtpCode
- AuditLog

All primary IDs use UUIDs. User records, auth tokens, OTPs, and audit logs include timestamps and indexes.

## Roles

Seeded system roles:

- STUDENT
- CLUB_ADMIN
- MODERATOR
- CAMPUS_ADMIN
- SUPER_ADMIN

## Permissions

Initial permission keys:

- user.read
- user.list
- user.update_status
- user.update_roles
- audit.read

## Auth Endpoints

Base path: `/api/v1/auth`

| Method | Endpoint               | Purpose                             |
| ------ | ---------------------- | ----------------------------------- |
| POST   | `/register`            | Create email/password account       |
| POST   | `/login`               | Login with email/password           |
| POST   | `/google`              | Login/register with Google ID token |
| POST   | `/send-otp`            | Send email OTP                      |
| POST   | `/verify-otp`          | Verify email OTP                    |
| POST   | `/verify-email`        | Verify email with token             |
| POST   | `/forgot-password`     | Create password reset token         |
| POST   | `/reset-password`      | Reset password                      |
| POST   | `/refresh`             | Rotate refresh token                |
| POST   | `/logout`              | Logout current session              |
| POST   | `/logout-all`          | Logout all sessions                 |
| GET    | `/sessions`            | List active sessions                |
| DELETE | `/sessions/:sessionId` | Revoke one session                  |

## User Endpoints

Base path: `/api/v1/users`

| Method | Endpoint      | Purpose                        |
| ------ | ------------- | ------------------------------ |
| GET    | `/me`         | Get authenticated user         |
| PATCH  | `/me`         | Update authenticated user      |
| DELETE | `/me`         | Soft delete authenticated user |
| GET    | `/:id`        | Public user profile            |
| GET    | `/`           | Admin/moderator user list      |
| PATCH  | `/:id/status` | Update user status             |
| PATCH  | `/:id/roles`  | Replace user roles             |

## Local Setup After Phase 1

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npx prisma db seed
npm run dev
```

## Verification Commands

```bash
npm run lint
npm run format:check
npm run test
npm run test:e2e
npm run build
```

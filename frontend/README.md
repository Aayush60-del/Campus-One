# CampusOne Flutter

Production-oriented Flutter + Dart frontend for CampusOne, using the same product/UI direction as the earlier React prototype and connecting to the existing NestJS + PostgreSQL backend.

## Included

- Onboarding, login, signup, forgot password
- Home dashboard and bottom navigation
- Marketplace and listing detail
- Lost & Found
- Campus events
- Real-time chat structure with Socket.IO
- Notifications
- Saved items
- Profile, edit profile, settings, my listings
- Create flows for Marketplace, Lost & Found, and Events
- Notes Sharing, PYQ, Clubs, and Campus Map UI modules
- Dio API client with JWT Bearer token injection
- Refresh-token retry handling
- `flutter_secure_storage` for tokens
- Riverpod state management
- GoRouter navigation
- Socket.IO `/chat` namespace integration
- Android emulator/local backend configuration
- CampusOne images extracted from the supplied UI references

## Important architecture note

The backend does **not** need to be rewritten for Flutter. This app uses the existing REST and Socket.IO contracts.

## 1. Install Flutter

Use a current stable Flutter SDK and ensure this works:

```bash
flutter doctor
```

## 2. Generate platform scaffolding and install packages

This ZIP contains the complete Dart application source. Because the build environment used to create this ZIP did not have the Flutter SDK installed, native Android/iOS wrapper folders are generated on your machine with Flutter's official project generator.

### Windows PowerShell

```powershell
./scripts/bootstrap.ps1
```

### macOS/Linux

```bash
./scripts/bootstrap.sh
```

Equivalent manual commands:

```bash
flutter create . --project-name campusone_flutter --org com.campusone --platforms android,ios,web
flutter pub get
dart run flutter_launcher_icons
flutter analyze
```

`flutter create .` generates only the native platform runner scaffolding needed by Flutter. The CampusOne Dart code, assets, routing, repositories, and UI are already included.

## 3. Run in demo mode

Demo mode is enabled by default, so the UI works without PostgreSQL, Redis, Cloudinary, Resend, or Firebase.

```bash
flutter run
```

## 4. Connect to the real backend

Start your CampusOne backend on port 5000, then run:

```powershell
cd ../backend
Copy-Item .env.example .env
npm install
docker compose up -d postgres redis
npm run prisma:generate
npm run prisma:migrate
npx prisma db seed
npm run dev
```

Expected URLs: backend `http://localhost:5000`, Swagger `http://localhost:5000/api/docs`, health `http://localhost:5000/api/v1/health`.

### Android emulator

```bash
flutter run \
  --dart-define=DEMO_MODE=false \
  --dart-define=API_BASE_URL=http://10.0.2.2:5000/api/v1 \
  --dart-define=SOCKET_BASE_URL=http://10.0.2.2:5000
```

PowerShell:

```powershell
flutter run `
  --dart-define=DEMO_MODE=false `
  --dart-define=API_BASE_URL=http://10.0.2.2:5000/api/v1 `
  --dart-define=SOCKET_BASE_URL=http://10.0.2.2:5000
```

### Physical Android device

Replace `192.168.1.5` with your computer's LAN IP. Phone and computer must be on the same network.
The backend listens on `0.0.0.0`; allow inbound TCP port 5000 through the laptop firewall for private networks.

```bash
flutter run \
  --dart-define=DEMO_MODE=false \
  --dart-define=API_BASE_URL=http://192.168.1.5:5000/api/v1 \
  --dart-define=SOCKET_BASE_URL=http://192.168.1.5:5000
```

### iOS simulator

```bash
flutter run \
  --dart-define=DEMO_MODE=false \
  --dart-define=API_BASE_URL=http://localhost:5000/api/v1 \
  --dart-define=SOCKET_BASE_URL=http://localhost:5000
```

## External services

The app can start without Cloudinary, Resend, Firebase, or Google OAuth.

- Avatar/media upload requires Cloudinary to be configured on the backend.
- Email reset/verification requires Resend.
- Push notifications require Firebase/FCM.
- Google Sign-In requires OAuth credentials.
- In-app notifications, REST APIs, and chat can still be developed independently.

The exhaustive endpoint and Socket.IO map is in [`../docs/flutter-backend-integration.md`](../docs/flutter-backend-integration.md).

## Recommended test sequence

1. Start PostgreSQL and Redis.
2. Start the NestJS backend.
3. Verify `/api/v1/health/readiness`.
4. Launch Flutter with `DEMO_MODE=false`.
5. Register/login.
6. Test profile.
7. Test Marketplace.
8. Test Lost & Found.
9. Test Events.
10. Test Chat and Socket.IO.
11. Test Notifications.

## Project structure

```text
lib/
  app/
  core/
    config/
    network/
    socket/
    storage/
    theme/
  data/
    demo/
    models/
    repositories/
  router/
  screens/
  state/
  widgets/
assets/images/
docs/
scripts/
test/
```

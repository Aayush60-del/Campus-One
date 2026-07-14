# Source validation

The project was generated in an environment where the Flutter SDK was not installed, so `flutter analyze`, `flutter test`, and a device build could not be executed here.

Checks completed in the generation environment:

- All Dart source files have balanced delimiters.
- All relative Dart imports resolve to files in the project.
- CampusOne UI assets are included and referenced from `pubspec.yaml`.
- The REST endpoint paths were aligned with the supplied CampusOne NestJS backend source.
- Lost & Found create fields match the backend DTO (`locationName`, `dateOccurred`).
- Marketplace create fields match the backend DTO.
- Search uses the backend `q` query parameter.
- Socket.IO uses the backend `/chat` namespace and JWT `auth.token` handshake.
- JWT access-token injection and refresh-token retry logic are included.

Run `./scripts/bootstrap.ps1` on Windows or `./scripts/bootstrap.sh` on macOS/Linux to generate official native platform runners and execute `flutter analyze` on your machine.

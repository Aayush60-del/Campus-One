#!/usr/bin/env bash
set -euo pipefail

command -v flutter >/dev/null 2>&1 || {
  echo "Flutter SDK is required."
  exit 1
}

if [ ! -d android ] || [ ! -d ios ] || [ ! -d web ]; then
  flutter create . --project-name campusone_flutter --org com.campusone --platforms android,ios,web
fi

mkdir -p android/app/src/debug
cat > android/app/src/debug/AndroidManifest.xml <<'EOF'
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:usesCleartextTraffic="true" />
</manifest>
EOF

# Permit local-network development without globally disabling ATS.
if command -v /usr/libexec/PlistBuddy >/dev/null 2>&1; then
  plist="ios/Runner/Info.plist"
  /usr/libexec/PlistBuddy -c "Add :NSAppTransportSecurity dict" "$plist" 2>/dev/null || true
  /usr/libexec/PlistBuddy -c "Add :NSAppTransportSecurity:NSAllowsLocalNetworking bool true" "$plist" 2>/dev/null || \
    /usr/libexec/PlistBuddy -c "Set :NSAppTransportSecurity:NSAllowsLocalNetworking true" "$plist"
fi

flutter pub get
dart run flutter_launcher_icons
flutter analyze
echo "CampusOne Flutter is ready."

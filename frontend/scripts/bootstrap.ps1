$ErrorActionPreference = "Stop"

if (-not (Get-Command flutter -ErrorAction SilentlyContinue)) {
  throw "Flutter SDK is not installed or not in PATH. Install Flutter, then run this script again."
}

if (-not (Test-Path "android") -or -not (Test-Path "ios") -or -not (Test-Path "web")) {
  flutter create . --project-name campusone_flutter --org com.campusone --platforms android,ios,web
}

# Allow local HTTP only in Android debug builds (10.0.2.2 / LAN IP).
$debugManifestDirectory = "android/app/src/debug"
New-Item -ItemType Directory -Force $debugManifestDirectory | Out-Null
$debugManifest = Join-Path $debugManifestDirectory "AndroidManifest.xml"
@'
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:usesCleartextTraffic="true" />
</manifest>
'@ | Set-Content $debugManifest

flutter pub get
dart run flutter_launcher_icons
flutter analyze
Write-Host "CampusOne Flutter is ready."

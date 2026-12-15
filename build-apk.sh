#!/usr/bin/env bash
# Local build: requires JDK 17 + Android SDK (ANDROID_HOME) + Gradle 8.9+ (or run `gradle wrapper` once).
set -euo pipefail
if [ -x ./gradlew ]; then ./gradlew assembleRelease; else gradle assembleRelease; fi
mkdir -p dist && cp app/build/outputs/apk/release/app-release.apk dist/GhostChat.apk
sha256sum dist/GhostChat.apk | tee dist/GhostChat.apk.sha256
echo "APK ready: dist/GhostChat.apk"

#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if [[ ! -f "$ROOT/android/ghostchat-upload.jks" || ! -f "$ROOT/android/keystore.properties" ]]; then
  echo "Upload key missing. Run bash scripts/create-upload-key.sh first."
  exit 1
fi
read -r -s -p "Upload-key password: " GHOSTCHAT_KEY_PASS
echo
if [[ -z "$GHOSTCHAT_KEY_PASS" ]]; then
  echo "Password cannot be empty."
  exit 1
fi
export GHOSTCHAT_KEY_PASS
cd "$ROOT"
GHOSTCHAT_BUILD_TYPE=release npm run apk
unset GHOSTCHAT_KEY_PASS

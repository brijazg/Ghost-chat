#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
KEYSTORE="$ROOT/android/ghostchat-upload.jks"
PROPS="$ROOT/android/keystore.properties"

if [[ -e "$KEYSTORE" || -e "$PROPS" ]]; then
  echo "An upload key or keystore.properties already exists. Refusing to overwrite it."
  echo "Back it up before making any changes."
  exit 1
fi

if ! command -v keytool >/dev/null 2>&1; then
  echo "keytool is required. Install a JDK (17 or newer) first."
  exit 1
fi

echo "Create this key on the adult Play Console account owner's trusted computer."
echo "Choose a strong unique password and save it in a password manager."
read -r -s -p "New upload-key password (minimum 12 characters): " PASS
echo
if [[ ${#PASS} -lt 12 ]]; then
  echo "Password must be at least 12 characters."
  exit 1
fi
read -r -s -p "Confirm password: " PASS2
echo
if [[ "$PASS" != "$PASS2" ]]; then
  echo "Passwords did not match."
  exit 1
fi

export GHOSTCHAT_KEY_PASS="$PASS"
keytool -genkeypair \
  -keystore "$KEYSTORE" \
  -storetype PKCS12 \
  -alias ghostchat-upload \
  -keyalg RSA \
  -keysize 3072 \
  -validity 10000 \
  -dname "CN=GhostChat Upload, O=GhostChat" \
  -storepass:env GHOSTCHAT_KEY_PASS \
  -keypass:env GHOSTCHAT_KEY_PASS

cat > "$PROPS" <<EOF
storeFile=ghostchat-upload.jks
storeType=PKCS12
keyAlias=ghostchat-upload
EOF
chmod 600 "$PROPS" "$KEYSTORE"
unset PASS PASS2 GHOSTCHAT_KEY_PASS
echo
echo "Upload key created. Back up android/ghostchat-upload.jks and its password separately."
echo "Do not email it, commit it to Git, or upload it to public storage."

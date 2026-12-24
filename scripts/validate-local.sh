#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

RUN_ANDROID=0
RUN_E2E=0
RUN_AXE=0
TARGET_URL=""

usage() {
  cat <<'USAGE'
Usage:
  bash scripts/validate-local.sh [--android] [--e2e URL] [--axe URL]

Runs the same core checks locally without relying on GitHub Actions runners.
Options:
  --android   Also build the Android debug APK (requires JDK 17+ and Android SDK 36).
  --e2e URL   Run Playwright end-to-end tests against a deployed URL.
  --axe URL   Run the axe accessibility audit against a deployed URL.
USAGE
}

while (($#)); do
  case "$1" in
    --android) RUN_ANDROID=1; shift ;;
    --e2e)
      [[ $# -ge 2 ]] || { echo "Missing URL after --e2e" >&2; exit 2; }
      RUN_E2E=1; TARGET_URL="$2"; shift 2 ;;
    --axe)
      [[ $# -ge 2 ]] || { echo "Missing URL after --axe" >&2; exit 2; }
      RUN_AXE=1; TARGET_URL="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
done

NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
if (( NODE_MAJOR < 22 )); then
  echo "Node.js 22 or newer is required; found $(node --version)." >&2
  exit 1
fi

echo "==> Installing exact lockfile dependencies"
npm ci --no-audit --no-fund

echo "==> Dependency vulnerability audit (high severity and above)"
npm audit --audit-level=high

echo "==> Authentication invariants"
npm run check:auth

echo "==> Unit tests"
npm test

echo "==> TypeScript"
npm run typecheck

echo "==> ESLint"
npm run lint

echo "==> Production web build (without running database migrations)"
npx vite build

if (( RUN_E2E )); then
  echo "==> Browser end-to-end tests: $TARGET_URL"
  BASE_URL="$TARGET_URL" npx playwright test e2e/ghostchat.spec.ts
fi

if (( RUN_AXE )); then
  echo "==> WCAG 2.2 AA accessibility audit: $TARGET_URL"
  TARGET_URL="$TARGET_URL" node scripts/accessibility-audit.mjs
fi

if (( RUN_ANDROID )); then
  command -v java >/dev/null || { echo "Java/JDK is required for Android builds." >&2; exit 1; }
  [[ -n "${ANDROID_HOME:-}${ANDROID_SDK_ROOT:-}" ]] || {
    echo "Set ANDROID_HOME or ANDROID_SDK_ROOT to an installed Android SDK." >&2
    exit 1
  }
  echo "==> Android debug APK"
  npm run apk
fi

echo
echo "LOCAL VALIDATION PASSED"
echo "This result is local only; it does not change GitHub branch-protection or required-check status."

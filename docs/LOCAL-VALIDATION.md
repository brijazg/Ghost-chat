# Free local validation (no GitHub Actions runner required)

GitHub Actions is currently refusing to start jobs because the account is locked for a billing issue. This is an account-level runner restriction, not evidence that the source code passed or failed those jobs. Do not try to evade the restriction, disable required protections, or publish fabricated green statuses.

## Run the core checks

Requirements: Node.js 22 or newer and npm. From the repository root:

```bash
bash scripts/validate-local.sh
```

The script uses `npm ci` (the committed lockfile), then runs the dependency audit, authentication invariants, unit tests, TypeScript, ESLint, and a production Vite build. It deliberately uses `npx vite build` rather than `npm run build`, because this repository's `build` script also runs database migrations; a local validation should not unexpectedly modify a configured database.

## Optional checks

Against a deployed test/preview URL:

```bash
bash scripts/validate-local.sh --e2e https://YOUR-TEST-URL
bash scripts/validate-local.sh --axe https://YOUR-TEST-URL
```

The E2E and axe checks need a reachable deployment. Playwright's Chromium browser must be installed first if it is not already available:

```bash
npx playwright install chromium
```

To also build the Android debug APK, install JDK 17+ and Android SDK 36 (including build-tools 36.0.0), set `ANDROID_HOME` or `ANDROID_SDK_ROOT`, then run:

```bash
bash scripts/validate-local.sh --android
```

A debug APK is for testing only. A signed Play release still requires the publisher's permanent upload key and must never use a temporary debug key as a substitute.

## What this does and does not mean

- A successful script run proves only that the listed checks passed on the machine where it ran.
- It does not create GitHub Actions check runs, override branch protection, or make PR checks green.
- It does not verify Render secrets, Firebase/FCM delivery, TURN connectivity, or two-device Android behavior.
- Keep the existing security, CodeQL, dependency-review, E2E, accessibility, and Android workflows enabled. Once the GitHub billing restriction is resolved, rerun them normally.
- Do not merge a PR that requires green checks based only on a local run unless the repository's authorized maintainers explicitly approve that policy change.

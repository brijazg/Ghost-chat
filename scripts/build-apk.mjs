import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync, copyFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const assets = resolve(root, "android/app/src/main/assets");
const dist = resolve(root, "dist");
mkdirSync(assets, { recursive: true });
mkdirSync(dist, { recursive: true });

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit", ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const signalingUrl = process.env.VITE_GHOSTCHAT_SIGNALING_URL?.trim();
if (!signalingUrl) {
  console.error("Set VITE_GHOSTCHAT_SIGNALING_URL to the deployed HTTPS Ghost Chat server origin before building the Android app.");
  process.exit(1);
}
try {
  const url = new URL(signalingUrl);
  if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash || (url.port && url.port !== "443")) {
    throw new Error("Expected an HTTPS origin with no path, query, or credentials.");
  }
} catch (error) {
  console.error("Invalid VITE_GHOSTCHAT_SIGNALING_URL:", error.message);
  process.exit(1);
}

const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
if (!sdk) {
  console.error("Set ANDROID_HOME or ANDROID_SDK_ROOT to your Android SDK folder.");
  process.exit(1);
}
const buildType = process.env.GHOSTCHAT_BUILD_TYPE === "release" ? "release" : "debug";
if (buildType === "release") {
  const keystoreProps = resolve(root, "android/keystore.properties");
  if (!existsSync(keystoreProps) || !existsSync(resolve(root, "android/ghostchat-upload.jks"))) {
    console.error("Upload key missing. Run: bash scripts/create-upload-key.sh");
    process.exit(1);
  }
  if (!process.env.GHOSTCHAT_KEY_PASS) {
    console.error("Signing password missing. Run: bash scripts/build-release.sh");
    process.exit(1);
  }
}

run("npx", ["@tailwindcss/cli", "-i", "src/styles.css", "-o", `${assets}/app.css`, "--minify"]);
let cssText = readFileSync(`${assets}/app.css`, "utf8");
const outfit = readFileSync(`${root}/src/assets/fonts/outfit.ttf`).toString("base64");
const plex = readFileSync(`${root}/src/assets/fonts/plex-mono.woff2`).toString("base64");
cssText = cssText.replace(/url\\((['"]?)[^)'"]*outfit\\.ttf\\1\\)/g, `url("data:font/ttf;base64,${outfit}")`);
cssText = cssText.replace(/url\\((['"]?)[^)'"]*plex-mono\\.woff2\\1\\)/g, `url("data:font/woff2;base64,${plex}")`);
writeFileSync(`${assets}/app.css`, cssText);

await build({
  entryPoints: [`${root}/src/android-main.tsx`],
  bundle: true,
  outfile: `${assets}/app.js`,
  format: "iife",
  minify: true,
  jsx: "automatic",
  target: "es2022",
  define: {
    "process.env.NODE_ENV": '"production"',
    "import.meta.env.VITE_GHOSTCHAT_SIGNALING_URL": JSON.stringify(signalingUrl),
    "import.meta.env.VITE_STUN_URLS": JSON.stringify(process.env.VITE_STUN_URLS || ""),
  },
  legalComments: "none",
});

const gradle = existsSync(resolve(root, "android/gradlew"))
  ? resolve(root, "android/gradlew")
  : (process.platform === "win32" ? "gradle.bat" : "gradle");
const gradleArgs = buildType === "release"
  ? ["-p", resolve(root, "android"), "bundleRelease", "assembleRelease"]
  : ["-p", resolve(root, "android"), "assembleDebug"];
run(gradle, gradleArgs, {
  env: { ...process.env, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk },
});

if (buildType === "debug") {
  const apk = resolve(root, "android/app/build/outputs/apk/debug/app-debug.apk");
  if (!existsSync(apk)) {
    console.error("Gradle completed but the debug APK was not found.");
    process.exit(1);
  }
  copyFileSync(apk, resolve(dist, "GhostChat-alpha-0.0.4-debug.apk"));
  console.log("Debug APK created: dist/GhostChat-alpha-0.0.4-debug.apk");
} else {
  const aab = resolve(root, "android/app/build/outputs/bundle/release/app-release.aab");
  const apk = resolve(root, "android/app/build/outputs/apk/release/app-release.apk");
  if (!existsSync(aab) || !existsSync(apk)) {
    console.error("Gradle completed but expected AAB/APK outputs were not found.");
    process.exit(1);
  }
  copyFileSync(aab, resolve(dist, "GhostChat-alpha-0.0.4.aab"));
  copyFileSync(apk, resolve(dist, "GhostChat-alpha-0.0.4.apk"));
  console.log("Release files created: dist/GhostChat-alpha-0.0.4.aab and dist/GhostChat-alpha-0.0.4.apk");
}

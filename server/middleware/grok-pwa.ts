/**
 * Deployed-app (Nitro) half of the platform PWA chrome. Auto-registered as
 * global h3 middleware because vite.config.ts sets `serverDir: "./server"` —
 * without that option Nitro v3 never scans this directory.
 *
 * - `?install=1&platform=ios` on a document path → the Home Screen tutorial,
 *   bundled into the server build via `?raw` (the public/ directory is CDN
 *   static output on Vercel and not readable from the function).
 * - `/__grok/manifest.webmanifest` → per-app-named manifest (kept out of
 *   public/ so this dynamic response is the only one).
 * - Other HTML documents → stream-inject PWA + OG head tags at `</head>`.
 *   OG identity is baked via `virtual:grok-og-identity` at `vite build`
 *   (this function cannot read `src/lib/og/site.json` or `public/og.jpg`).
 *   This must be a middleware transforming `next()`: h3 discards the `response`
 *   runtime hook's return value, and `render:html` does not exist in Nitro v3.
 */
import installPageTemplate from "../../scripts/install-page.html?raw";
import { grokOgIdentity } from "virtual:grok-og-identity";
import {
  acceptsHtml,
  createHeadInjector,
  isDocumentPath,
  isInstallQuery,
  renderInstallPageHtml,
  renderWebManifest,
} from "../../scripts/grok-pwa-shared.mjs";

interface GrokPwaEvent {
  url: URL;
  req: { method: string; headers: Headers };
}

function requestHost(event: GrokPwaEvent): string {
  return (
    event.req.headers.get("x-forwarded-host") ?? event.req.headers.get("host") ?? event.url.host
  );
}

function injectHeadStreaming(response: Response, host: string): Response {
  const injector = createHeadInjector({
    host,
    site: grokOgIdentity.site,
  });
  const transformed = response.body!.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        for (const out of injector.push(chunk)) controller.enqueue(out);
      },
      flush(controller) {
        for (const out of injector.flush()) controller.enqueue(out);
      },
    }),
  );
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(transformed, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default async function grokPwaMiddleware(
  event: GrokPwaEvent,
  next: () => unknown | Promise<unknown>,
): Promise<unknown> {
  const method = (event.req.method ?? "GET").toUpperCase();
  if (method !== "GET") return next();

  const path = event.url.pathname;
  const urlWithQuery = path + event.url.search;

  if (path === "/downloads" || path === "/downloads/") {
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#071b3a"><title>Ghost Chat downloads</title>
<style>
:root{color-scheme:dark;font-family:Inter,system-ui,sans-serif;background:#071326;color:#eef5ff}
*{box-sizing:border-box}body{margin:0;padding:32px 18px;background:radial-gradient(circle at 15% 0%,#123b78 0,transparent 38%),#071326}
main{max-width:980px;margin:auto}.brand{color:#7db6ff;font-size:12px;letter-spacing:.2em;text-transform:uppercase;font-weight:700}
h1{font-size:clamp(34px,6vw,54px);margin:14px 0}.lead{color:#b6c8df;line-height:1.7;max-width:720px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px;margin:32px 0}
.card{border:1px solid #27456e;background:#0d203b;border-radius:20px;padding:22px;display:flex;flex-direction:column;min-height:250px}
h2{font-size:21px;margin:0 0 12px}.card p{color:#b6c8df;line-height:1.65;flex:1}
a.button{display:block;text-align:center;padding:13px 15px;border-radius:12px;background:#438de8;color:#06162b;text-decoration:none;font-weight:700}
a.secondary{background:transparent;color:#a8ceff;border:1px solid #42658d}
footer{border-top:1px solid #27456e;padding-top:20px;color:#91a9c7;font-size:13px;line-height:1.7}
a{color:#a8ceff}
</style></head>
<body><main>
<p class="brand">brijazg-apps · Copyright © 2026</p>
<h1>Ghost Chat downloads</h1>
<p class="lead">Choose how to use Ghost Chat. The hosted web app is available now. Android release files and a native iOS app will be linked here only after their builds and release checks are complete.</p>
<section class="grid">
<article class="card"><h2>Web app</h2><p>Open the current hosted Ghost Chat application in your browser.</p><a class="button" href="/">Open web app</a></article>
<article class="card"><h2>Android APK</h2><p>No verified APK release artifact is published yet. A debug APK is for testing only; the Google Play package must be signed and validated.</p><a class="button secondary" href="https://github.com/brijazg/Ghost-chat/actions/workflows/android-alpha-debug.yml">View Android build status</a></article>
<article class="card"><h2>iPhone / iOS</h2><p>A native App Store or TestFlight build is not available. On iPhone, you can add the web app to your Home Screen as a PWA shortcut.</p><a class="button secondary" href="/?install=1&amp;platform=ios">iPhone install instructions</a></article>
</section>
<section class="card"><h2>Release status</h2><p>Current baseline: 0.1.1 release candidate. Google Play publication is not complete. Signing credentials, physical-device testing, Play Console declarations, store assets, and final privacy-policy verification remain necessary.</p><p>Support: <a href="mailto:brijazgapps@gmail.com">brijazgapps@gmail.com</a></p></section>
<footer>Created by brijazg-apps · Copyright © 2026 brijazg-apps. All rights reserved. · <a href="/privacy">Privacy policy</a> · <a href="https://github.com/brijazg/Ghost-chat">GitHub repository</a></footer>
</main></body></html>`;
    return new Response(html, {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" },
    });
  }

  if (path === "/__grok/manifest.webmanifest" || path === "/__grok/manifest.json") {
    return new Response(renderWebManifest(requestHost(event)), {
      headers: {
        "content-type": "application/manifest+json; charset=utf-8",
        "cache-control": "no-cache",
      },
    });
  }

  if (
    isInstallQuery(urlWithQuery) &&
    isDocumentPath(path) &&
    acceptsHtml(event.req.headers.get("accept"))
  ) {
    const html = renderInstallPageHtml(installPageTemplate, {
      host: requestHost(event),
      url: urlWithQuery,
    });
    return new Response(html, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-cache",
      },
    });
  }

  if (!isDocumentPath(path)) return next();

  const result = await next();
  if (
    result instanceof Response &&
    result.body &&
    String(result.headers.get("content-type") ?? "").includes("text/html") &&
    !result.headers.get("content-encoding")
  ) {
    return injectHeadStreaming(result, requestHost(event));
  }
  return result;
}

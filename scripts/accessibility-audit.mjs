import { chromium } from "playwright";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");
const target = process.env.TARGET_URL;

if (!target || !/^https?:\/\//i.test(target)) {
  throw new Error("TARGET_URL must be a valid HTTP(S) deployment URL");
}

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const response = await page.goto(target, { waitUntil: "networkidle", timeout: 60000 });
  if (!response || response.status() >= 400) {
    throw new Error(`Deployment returned HTTP ${response?.status() ?? "no response"}`);
  }

  await page.addScriptTag({ path: axePath });
  const results = await page.evaluate(async () =>
    window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    }),
  );

  console.log(JSON.stringify({
    url: target,
    passes: results.passes.length,
    incomplete: results.incomplete.length,
    violations: results.violations.map(({ id, impact, description, nodes }) => ({
      id, impact, description, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
    })),
  }, null, 2));

  if (results.violations.length) process.exitCode = 1;
} finally {
  await browser.close();
}

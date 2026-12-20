import { expect, test } from "playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";

const wcagTags = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
];

test("deployed GhostChat pages have no automated WCAG 2.2 AA violations", async ({ page }, testInfo) => {
  const baseUrl = process.env.BASE_URL;
  expect(baseUrl, "BASE_URL must be supplied by the deployment event").toBeTruthy();

  const pages = [
    { name: "home", url: new URL("/", baseUrl!).toString() },
    { name: "privacy", url: new URL("/privacy", baseUrl!).toString() },
  ];
  const report: Array<{ page: string; url: string; violations: unknown[]; incomplete: unknown[] }> = [];

  for (const target of pages) {
    await page.goto(target.url, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await expect(page.locator("body")).not.toBeEmpty();

    const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
    report.push({
      page: target.name,
      url: target.url,
      violations: results.violations,
      incomplete: results.incomplete,
    });

    expect(
      results.violations,
      `axe-core found WCAG 2.2 AA violations on ${target.name}: ${results.violations.map((v) => v.id).join(", ")}`,
    ).toEqual([]);
  }

  await mkdir(testInfo.outputPath(), { recursive: true });
  const reportPath = testInfo.outputPath("axe-results.json");
  await writeFile(reportPath, JSON.stringify(report, null, 2));
  await testInfo.attach("axe-accessibility-results", {
    path: reportPath,
    contentType: "application/json",
  });
});

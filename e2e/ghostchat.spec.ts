import { expect, test } from "playwright/test";

test("deployed GhostChat page responds and renders a document", async ({ page }) => {
  const baseUrl = process.env.BASE_URL;

  expect(baseUrl, "BASE_URL must be supplied by the deployment event").toBeTruthy();

  const response = await page.goto(baseUrl!, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });

  expect(response, "deployment should return an HTTP response").not.toBeNull();
  expect(response!.status(), "deployment should respond successfully").toBeLessThan(400);
  await expect(page.locator("body")).not.toBeEmpty();
  await expect(page).toHaveTitle(/.+/);
});

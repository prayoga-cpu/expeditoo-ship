import { test, expect } from "@playwright/test";

// The first thing a device matrix must prove is that every project can load
// the public home page — and that nothing on it overflows a phone sideways.
test("home page loads and does not scroll sideways", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("transport rapide");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

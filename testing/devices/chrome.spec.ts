import { expect, test, type Page } from "@playwright/test";
import { signedInContext } from "./api";
import type { Who } from "./accounts";

/**
 * The top bar and the tab bar give way to the page (use-scroll-chrome.tsx):
 * hidden when the user scrolls down, back at the smallest scroll up, always
 * there from `lg`, and never hidden on a page too short to scroll back from.
 */
const SCREENS: Array<{ who: Who; path: string; name: string }> = [
  { who: "requester", path: "/help", name: "user shell" },
  { who: "carrier", path: "/expedion", name: "driver board" },
  { who: "admin", path: "/admin/users", name: "admin shell" },
];

const SETTLE = 700; // transition 300 ms + the hook's own settle window

const bars = (page: Page) =>
  page.evaluate(() => {
    // The collapsing row around the bar (ChromeCollapse), not the <header>:
    // the header keeps its own height and is clipped by the row.
    const header = document.querySelector("header")!.parentElement!.parentElement!.getBoundingClientRect();
    const nav = document.querySelector("nav[aria-label]:not([class*='sidebar'])");
    const navRect = Array.from(document.querySelectorAll("nav"))
      .map((n) => n.getBoundingClientRect())
      .find((r) => r.bottom >= window.innerHeight - 1 || r.top >= window.innerHeight - 1);
    return {
      headerHeight: Math.round(header.height),
      headerBottom: Math.round(header.bottom),
      navTop: navRect ? Math.round(navRect.top) : null,
      viewport: window.innerHeight,
      hasNav: Boolean(nav),
      chrome: document.querySelector("[data-chrome]")?.getAttribute("data-chrome"),
    };
  });

const scrollMainTo = (page: Page, top: number) =>
  page.evaluate((y) => document.querySelector("main")!.scrollTo({ top: y }), top);

for (const screen of SCREENS) {
  test(`chrome — ${screen.name}`, async ({ browser }) => {
    const ctx = await signedInContext(browser, screen.who);
    const page = await ctx.newPage();
    await page.goto(screen.path);
    await page.locator("main").first().waitFor();
    await page.waitForLoadState("networkidle").catch(() => undefined);

    const width = page.viewportSize()!.width;
    const room = await page.evaluate(() => {
      const m = document.querySelector("main")!;
      return m.scrollHeight - m.clientHeight;
    });
    const start = await bars(page);
    expect(start.chrome, "starts shown").toBe("shown");
    expect(start.headerHeight).toBeGreaterThan(30);

    if (width >= 1024) {
      await scrollMainTo(page, 400);
      await page.waitForTimeout(SETTLE);
      expect((await bars(page)).headerHeight, "desktop keeps its top bar").toBeGreaterThan(30);
      await ctx.close();
      return;
    }

    test.skip(room < 300, `${screen.path} has only ${room}px to scroll on this device`);

    // Down: both bars go.
    await scrollMainTo(page, 120);
    await page.waitForTimeout(150);
    await scrollMainTo(page, 320);
    await page.waitForTimeout(SETTLE);
    const down = await bars(page);
    expect(down.chrome).toBe("hidden");
    expect(down.headerBottom, "top bar collapsed away").toBeLessThanOrEqual(1);
    if (down.navTop !== null) expect(down.navTop, "tab bar slid off").toBeGreaterThanOrEqual(down.viewport - 1);

    // Up by a little: both bars return.
    await scrollMainTo(page, 290);
    await page.waitForTimeout(SETTLE);
    const up = await bars(page);
    expect(up.chrome).toBe("shown");
    expect(up.headerHeight).toBeGreaterThan(30);
    if (up.navTop !== null) expect(up.navTop).toBeLessThan(up.viewport - 40);

    // Back to the top: shown, and stays shown.
    await scrollMainTo(page, 0);
    await page.waitForTimeout(SETTLE);
    expect((await bars(page)).chrome).toBe("shown");
    await ctx.close();
  });
}

test("chrome — a short page never hides its bars", async ({ browser }) => {
  const ctx = await signedInContext(browser, "carrier");
  const page = await ctx.newPage();
  await page.goto("/carrier/application");
  await page.locator("main").first().waitFor();
  const room = await page.evaluate(() => {
    const m = document.querySelector("main")!;
    return m.scrollHeight - m.clientHeight;
  });
  test.skip(room >= 200, "this page scrolls; the short-page rule needs one that does not");
  await scrollMainTo(page, room);
  await page.waitForTimeout(SETTLE);
  expect((await bars(page)).chrome).toBe("shown");
  await ctx.close();
});

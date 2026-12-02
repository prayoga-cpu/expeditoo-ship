import { expect, test } from "@playwright/test";
import { signedInContext } from "./api";
import type { Who } from "./accounts";

/**
 * 8 px of page margin on a phone, 2026-12-02 (« reduce the container margin to
 * the screen », 2 px was asked, then judged too tight: 8 px, as a feed app does).
 * Every signed-in screen sits in a shell that gives `p-2` below `md`, and a page adds none of its own below
 * `sm`. What is checked, per device and per screen:
 *  - the document never scrolls sideways (a gutter this thin is where a
 *    too-wide table or a lost `min-w-0` shows first);
 *  - the page's first block starts 6–12 px from the screen edge: not the old
 *    32 px (shell + page), not touching;
 *  - nothing painted in <main> starts left of the screen.
 * Screenshots are attached for the eye; the numbers are for the regression.
 */
const SCREENS: Array<{ who: Who; path: string; name: string }> = [
  { who: "carrier", path: "/home", name: "driver-home" },
  { who: "carrier", path: "/expedion", name: "board" },
  { who: "carrier", path: "/carrier/offers", name: "my-offers" },
  { who: "carrier", path: "/carrier/trips", name: "trips" },
  { who: "requester", path: "/listings/me", name: "my-requests" },
  { who: "requester", path: "/create", name: "create" },
  { who: "requester", path: "/messages", name: "messages" },
  { who: "requester", path: "/profile", name: "profile" },
  { who: "requester", path: "/help", name: "help" },
  { who: "admin", path: "/admin/users", name: "admin-users" },
];

for (const screen of SCREENS) {
  test(`gutter — ${screen.name}`, async ({ browser }, info) => {
    const ctx = await signedInContext(browser, screen.who);
    const page = await ctx.newPage();
    await page.goto(screen.path);
    await page.locator("main").first().waitFor();
    await page.waitForLoadState("networkidle").catch(() => undefined);

    const width = page.viewportSize()!.width;
    const m = await page.evaluate(() => {
      const main = document.querySelector("main")!;
      // Inside the shell's padded wrapper (main > div), not the wrapper itself:
      // it spans the screen, and its padding is what is being measured.
      const blocks = Array.from(main.querySelectorAll<HTMLElement>(":scope > div *")).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > window.innerWidth * 0.6 && r.height > 20;
      });
      const first = blocks[0]?.getBoundingClientRect();
      const lefts = blocks.map((el) => el.getBoundingClientRect().left);
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        firstLeft: first ? first.left : null,
        minLeft: lefts.length ? Math.min(...lefts) : null,
      };
    });

    await page.screenshot({ path: info.outputPath(`${screen.name}.png`), fullPage: false });
    expect(m.overflow, "no sideways scroll").toBeLessThanOrEqual(1);
    if (width < 640 && m.firstLeft !== null) {
      expect(m.firstLeft, "first block is not pushed in by a second gutter").toBeLessThanOrEqual(12);
      expect(m.firstLeft, "first block is not against the screen edge").toBeGreaterThanOrEqual(6);
      expect(m.minLeft!, "nothing starts off-screen").toBeGreaterThanOrEqual(-1);
    }
    await ctx.close();
  });
}

import { test, expect } from "@playwright/test";

/**
 * SEO / AEO / GEO, as a crawler and a share preview see the site (2.102.0,
 * docs/specs/seo_aeo_geo_spec.md). Read from the server's HTML — what the
 * browser is given before any script runs — on every device profile.
 */
test.describe("home page head", () => {
  test("declares its favicon, in sizes a search engine accepts", async ({ page, request }) => {
    await page.goto("/");
    const icons = await page.locator('head link[rel~="icon"]').evaluateAll((links) =>
      links.map((link) => ({ href: (link as HTMLLinkElement).getAttribute("href")!, sizes: link.getAttribute("sizes") }))
    );
    expect(icons.length).toBeGreaterThanOrEqual(3);
    // At least one declared icon is a multiple of 48 px (Google's rule).
    expect(icons.some((icon) => /^(48|96|144|192)x/.test(icon.sizes ?? ""))).toBeTruthy();

    for (const icon of icons) {
      const res = await request.get(icon.href);
      expect(res.status(), icon.href).toBe(200);
    }
    // The .ico is small and holds only small entries (it was 416 KB).
    const ico = await request.get("/favicon.ico");
    expect(ico.headers()["content-type"]).toMatch(/icon|octet/);
    expect((await ico.body()).length).toBeLessThan(20_000);
  });

  test("has a title, description, canonical and share preview", async ({ page, request }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Expeditop/i);
    const meta = (selector: string) => page.locator(selector).first().getAttribute("content");
    expect((await meta('meta[name="description"]'))!.length).toBeGreaterThan(60);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
    expect(await meta('meta[property="og:title"]')).toContain("EXPEDITOP");
    expect(await meta('meta[property="og:locale"]')).toBe("fr_FR");
    expect(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");

    const ogImage = await meta('meta[property="og:image"]');
    expect(ogImage).toBeTruthy();
    const res = await request.get(new URL(ogImage!).pathname + new URL(ogImage!).search);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
    expect((await res.body()).length).toBeGreaterThan(5_000);
  });

  test("carries structured data: organisation, website, service and the FAQ it prints", async ({ page }) => {
    await page.goto("/");
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent ?? "null")));
    const flat = blocks.flat();
    const types = flat.map((entry) => entry["@type"]);
    expect(types).toEqual(expect.arrayContaining(["Organization", "WebSite", "Service", "FAQPage"]));

    const faq = flat.find((entry) => entry["@type"] === "FAQPage");
    const printed = await page.locator("#faq h3").count();
    expect(faq.mainEntity).toHaveLength(printed);
    for (const question of faq.mainEntity) expect(question.acceptedAnswer.text.length).toBeGreaterThan(20);
  });

  test("states one h1 and has no sideways scroll on this device", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveCount(1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});

test.describe("crawler files", () => {
  test("robots.txt agrees with the indexing header", async ({ request }) => {
    const home = await request.get("/");
    const noindex = /noindex/.test(home.headers()["x-robots-tag"] ?? "");
    const robots = await (await request.get("/robots.txt")).text();
    if (noindex) {
      // Not production: shut, and no sitemap offered.
      expect(robots).toMatch(/Disallow: \//);
      expect(robots).not.toMatch(/Sitemap:/);
    } else {
      expect(robots).toMatch(/User-Agent: \*/i);
      expect(robots).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);
      expect(robots).toMatch(/Disallow: \/api\//);
      expect(robots).toMatch(/GPTBot/);
    }
  });

  test("sitemap.xml lists the public pages and nothing behind a session", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const xml = await res.text();
    for (const path of ["/verification", "/contact", "/terms", "/privacy", "/legal-notice"]) {
      expect(xml).toContain(`${path}</loc>`);
    }
    for (const path of ["/admin", "/messages", "/create", "/api/"]) expect(xml).not.toContain(path);
  });

  test("llms.txt defines the service in plain text", async ({ request }) => {
    const res = await request.get("/llms.txt");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/plain");
    expect(await res.text()).toMatch(/^# EXPEDITOP/);
  });
});

test.describe("what must not be indexed", () => {
  test("the sign-in page asks not to be indexed", async ({ page }) => {
    await page.goto("/signin");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("every page the sitemap lists has its own canonical and its own title", async ({ page, request }) => {
    // /help and /changelog once served the home page's title and no canonical:
    // indexable, and indistinguishable from `/` to a crawler (2.106.0).
    const xml = await (await request.get("/sitemap.xml")).text();
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(paths.length).toBeGreaterThan(10);
    await page.goto("/");
    const homeTitle = await page.title();
    for (const path of paths.filter((p) => p !== "/")) {
      await page.goto(path);
      await expect(page.locator('link[rel="canonical"]'), path).toHaveAttribute("href", new RegExp(`${path}$`));
      expect(await page.title(), path).not.toBe(homeTitle);
    }
  });

  test("a legal page has its own canonical, not the home page's", async ({ page }) => {
    await page.goto("/terms");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/terms$/);
  });
});

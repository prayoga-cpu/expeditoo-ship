import { expect, test } from "@playwright/test";

/**
 * The guides (docs/specs/blog_guides_spec.md), on every device profile: the
 * index and a long article render, say what search engines read, the share
 * picture is a real PNG, and nothing scrolls sideways.
 */
const SLUG = "faire-transporter-un-meuble";

test("the index lists the guides and declares its feed", async ({ page, request }) => {
  await page.goto("/blog");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  expect(await page.locator('main a[href^="/blog/"]').count()).toBeGreaterThanOrEqual(8);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/blog$/);
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute("href", /\/blog\/feed\.xml$/);

  const feed = await request.get("/blog/feed.xml");
  expect(feed.status()).toBe(200);
  expect(feed.headers()["content-type"]).toContain("application/rss+xml");
  expect(((await feed.text()).match(/<item>/g) ?? []).length).toBeGreaterThanOrEqual(8);
});

test("an article reads as an article: one h1, contents, questions, a way to post", async ({ page }) => {
  const res = await page.goto(`/blog/${SLUG}`);
  expect(res!.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page).toHaveTitle(/Faire transporter un meuble/);
  await expect(page.getByRole("navigation", { name: "Sommaire" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Questions fréquentes" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Publier ma demande" })).toHaveAttribute("href", /^\/create/);

  // A contents link scrolls to a real heading.
  const first = page.getByRole("navigation", { name: "Sommaire" }).getByRole("link").first();
  const id = (await first.getAttribute("href"))!.slice(1);
  await expect(page.locator(`#${id}`)).toHaveCount(1);
});

test("its head: canonical, article preview, structured data", async ({ page, request }) => {
  await page.goto(`/blog/${SLUG}`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/blog/${SLUG}$`));
  const meta = (selector: string) => page.locator(selector).first().getAttribute("content");
  expect(await meta('meta[property="og:type"]')).toBe("article");
  expect(await meta('meta[property="og:locale"]')).toBe("fr_FR");
  expect((await meta('meta[name="description"]'))!.length).toBeGreaterThan(100);

  const ogImage = new URL((await meta('meta[property="og:image"]'))!);
  const image = await request.get(ogImage.pathname);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toContain("image/png");
  expect((await image.body()).length).toBeGreaterThan(5_000);

  const blocks = (
    await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) => nodes.map((n) => JSON.parse(n.textContent ?? "null")))
  ).flat();
  const types = blocks.map((b) => b["@type"]);
  expect(types).toEqual(expect.arrayContaining(["BlogPosting", "BreadcrumbList", "FAQPage"]));
  const post = blocks.find((b) => b["@type"] === "BlogPosting");
  expect(post.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(post.author["@type"]).toBe("Organization");
  const faq = blocks.find((b) => b["@type"] === "FAQPage");
  // The marked-up questions are the printed ones.
  for (const q of faq.mainEntity) await expect(page.getByRole("heading", { level: 3, name: q.name })).toBeVisible();
});

test("every internal link of every guide answers", async ({ page, request }) => {
  await page.goto("/blog");
  const slugs = await page.locator('main a[href^="/blog/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")!))]);
  const targets = new Set<string>(slugs);
  for (const path of slugs) {
    const html = await (await request.get(path)).text();
    for (const m of html.matchAll(/<article[\s\S]*?<\/article>/g)) {
      for (const link of m[0].matchAll(/href="(\/[^"#?]*)/g)) targets.add(link[1]);
    }
  }
  for (const path of targets) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBeLessThan(400);
  }
});

test("an unknown guide is a 404", async ({ page }) => {
  const res = await page.goto("/blog/ce-guide-n-existe-pas");
  expect(res!.status()).toBe(404);
});

test("the sitemap and llms files carry the guides", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain(`/blog/${SLUG}`);
  expect(xml).toMatch(/\/blog<\/loc>/);
  const llms = await (await request.get("/llms.txt")).text();
  expect(llms).toContain(`/blog/${SLUG}`);
  const full = await request.get("/llms-full.txt");
  expect(full.status()).toBe(200);
  expect(await full.text()).toContain("# Faire transporter un meuble");
});

test("neither the index nor an article scrolls sideways", async ({ page }) => {
  for (const path of ["/blog", `/blog/${SLUG}`, "/blog/objet-abime-a-la-livraison-les-bons-reflexes"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

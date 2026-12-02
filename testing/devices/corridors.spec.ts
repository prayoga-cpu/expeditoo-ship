import { expect, test } from "@playwright/test";
import { asApi, createJob } from "./api";

/**
 * Route pages (docs/specs/corridor_pages_spec.md), on every device profile.
 *
 * The bar for a page is three published direct requests from two requesters, so
 * the suite first posts four Lyon → Nantes (two people, two each; `createJob`
 * always posts that route). The hub and the sitemap are rebuilt hourly, so run
 * this against a server **started after** the seed has run once: the first run
 * seeds, rebuild or restart, the next run reads.
 */
const SLUG = "lyon-vers-nantes";

// Never probe the page first: a 404 is cached for an hour, and would be the
// page the tests then read. Seeding is cheap; a scratch database is assumed.
let seeded = false;
test.beforeAll(async ({}, info) => {
  if (seeded) return;
  const baseURL = info.project.use.baseURL!;
  for (const who of ["requester", "requester2"] as const) {
    const api = await asApi(baseURL, who);
    for (const n of [1, 2]) await createJob(api, `corridor ${who} ${n}`);
    await api.dispose();
  }
  seeded = true;
});

test("the hub lists the corridor and links it", async ({ page }) => {
  await page.goto("/transport");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const link = page.getByRole("link", { name: /Lyon → Nantes/ });
  await expect(link).toHaveAttribute("href", `/transport/${SLUG}`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/transport$/);
});

test("the corridor page states its numbers and how to post", async ({ page }) => {
  const res = await page.goto(`/transport/${SLUG}`);
  expect(res!.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Transport Lyon → Nantes");
  await expect(page.getByText("demandes publiées ces 12 derniers mois")).toBeVisible();

  const requests = Number(await page.getByText("demandes publiées ces 12 derniers mois").locator("xpath=preceding-sibling::span").innerText());
  expect(requests).toBeGreaterThanOrEqual(3);

  await expect(page.getByRole("link", { name: /Publier ma demande/ })).toHaveAttribute(
    "href",
    "/create?from=Lyon&to=Nantes"
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/transport/${SLUG}$`));
  await expect(page).toHaveTitle(/Transport Lyon → Nantes/);
});

test("it publishes nothing that identifies a request or a person", async ({ page }) => {
  await page.goto(`/transport/${SLUG}`);
  const html = await page.content();
  expect(html).not.toMatch(/rue de la République|rue Crébillon|69001|44000|@demo\.expeditop\.test/);
  expect(html).not.toMatch(/\/listing\/[0-9a-f]{8}-/);
});

test("structured data: breadcrumb and service, no FAQ", async ({ page }) => {
  await page.goto(`/transport/${SLUG}`);
  const blocks = (
    await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent ?? "null")))
  ).flat();
  const types = blocks.map((b) => b["@type"]);
  expect(types).toEqual(expect.arrayContaining(["BreadcrumbList", "Service"]));
  expect(types).not.toContain("FAQPage");
  const crumbs = blocks.find((b) => b["@type"] === "BreadcrumbList");
  expect(crumbs.itemListElement.map((i: { name: string }) => i.name)).toEqual(["Accueil", "Trajets", "Lyon → Nantes"]);
});

test("a corridor with no demand is a 404, not an empty page", async ({ page }) => {
  const res = await page.goto("/transport/atlantis-vers-mordor");
  expect(res!.status()).toBe(404);
  const bad = await page.goto("/transport/Not%20A%20Slug");
  expect(bad!.status()).toBe(404);
});

test("the sitemap lists the corridor and the hub", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain(`/transport/${SLUG}`);
  expect(xml).toMatch(/\/transport<\/loc>/);
});

test("neither page scrolls sideways", async ({ page }) => {
  for (const path of ["/transport", `/transport/${SLUG}`]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

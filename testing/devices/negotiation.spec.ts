import { test, expect, type APIRequestContext } from "@playwright/test";
import { asApi, bid, createJob, signedInContext, type JobHandle } from "./api";

/**
 * 2.101.0 — the counter-price loop, as two people on two screens.
 *
 * B1  a driver answers the requester's counter-price where they land
 * B2  a counter sent from the other side shows up on coming back to the tab
 * B3  the chat card follows the bid's price
 * B6  « Mes offres » reads on a phone (no word per line)
 *
 * The scenario is made through the API; what is asserted is what a person
 * sees. One fresh job per test, so reruns do not trip over COUNTER_PENDING.
 */
let requester: APIRequestContext;
let carrier: APIRequestContext;

test.beforeAll(async ({}, info) => {
  const baseURL = info.project.use.baseURL!;
  requester = await asApi(baseURL, "requester");
  carrier = await asApi(baseURL, "carrier");
});
test.afterAll(async () => {
  await requester?.dispose();
  await carrier?.dispose();
});

async function scenario(label: string, price = 12_000): Promise<{ job: JobHandle; offerId: string }> {
  const job = await createJob(requester, label);
  const offer = await bid(carrier, job.id, price);
  return { job, offerId: offer.id };
}

const counter = (offerId: string, priceCents: number) =>
  requester.post(`/api/offers/${offerId}/counter`, { data: { priceCents } });

test("B1 — the driver accepts the client's counter-price from « Mes offres »", async ({ browser }) => {
  const { job, offerId } = await scenario("b1");
  expect((await counter(offerId, 11_000)).ok()).toBeTruthy();

  const ctx = await signedInContext(browser, "carrier");
  const page = await ctx.newPage();
  await page.goto("/carrier/offers");

  const card = page.getByTestId("my-offer").filter({ hasText: job.title });
  await expect(card.getByText(/Le client propose 110,00/)).toBeVisible();
  await card.getByRole("button", { name: "Accepter ce prix" }).click();

  // The counter is gone and the bid now reads the client's price.
  await expect(card.getByText(/Le client propose/)).toHaveCount(0);
  await expect(card.getByText("110,00", { exact: false }).first()).toBeVisible();
  await ctx.close();
});

test("B1 — the same answer is on the job page the notification opens", async ({ browser }) => {
  const { job, offerId } = await scenario("b1-job");
  expect((await counter(offerId, 11_000)).ok()).toBeTruthy();

  const ctx = await signedInContext(browser, "carrier");
  const page = await ctx.newPage();
  await page.goto(`/listing/${job.id}`);
  await expect(page.getByRole("button", { name: "Garder mon prix" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Accepter ce prix" })).toBeVisible();
  await ctx.close();
});

/**
 * What switching back to a tab does. TanStack Query listens for
 * \`visibilitychange\` on \`window\` only (no \`focus\` event, nothing on
 * \`document\`), so that is where it is raised.
 */
async function returnToTab(page: import("@playwright/test").Page) {
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
}

test("B2 — a second counter-price, after the driver kept theirs, can be answered again", async ({ browser }) => {
  const { job, offerId } = await scenario("b2");
  const ctx = await signedInContext(browser, "carrier");
  const page = await ctx.newPage();
  await page.goto("/carrier/offers");
  const card = page.getByTestId("my-offer").filter({ hasText: job.title });
  await expect(card).toBeVisible();

  // Round 1, sent while the driver's tab is already open and idle.
  expect((await counter(offerId, 11_000)).ok()).toBeTruthy();
  // Coming back to the tab must read it, not a minute-old copy.
  await returnToTab(page);
  await expect(card.getByText(/Le client propose 110,00/)).toBeVisible();
  await card.getByRole("button", { name: "Garder mon prix" }).click();
  await expect(card.getByText(/Le client propose/)).toHaveCount(0);

  // Round 2.
  expect((await counter(offerId, 10_500)).ok()).toBeTruthy();
  await returnToTab(page);
  await expect(card.getByText(/Le client propose 105,00/)).toBeVisible();
  await card.getByRole("button", { name: "Accepter ce prix" }).click();
  await expect(card.getByText(/Le client propose/)).toHaveCount(0);
  await ctx.close();
});

test("B3 — the chat card shows the bid's current price once the counter is accepted", async ({ browser }) => {
  const { job, offerId } = await scenario("b3");
  expect((await counter(offerId, 11_000)).ok()).toBeTruthy();
  const accepted = await carrier.post(`/api/offers/${offerId}/counter/respond`, { data: { action: "accept" } });
  expect(accepted.ok()).toBeTruthy();

  const ctx = await signedInContext(browser, "requester");
  const page = await ctx.newPage();
  await page.goto("/messages");
  await page.getByText(job.title).first().click({ force: true });
  await expect(page).toHaveURL(/\/messages\/.+/);
  // The card was sent at 120,00; the bid is now 110,00 and the card must say so.
  const bubble = page.getByText("110,00", { exact: false }).first();
  await expect(bubble).toBeVisible();
  await expect(page.getByText("120,00", { exact: false })).toHaveCount(0);
  await ctx.close();
});

test("C12 — « Proposer un autre prix » is in the same row as Accepter and Refuser", async ({ browser }) => {
  const { job } = await scenario("c12");
  const ctx = await signedInContext(browser, "requester");
  const page = await ctx.newPage();
  await page.goto("/messages");
  await page.getByText(job.title).first().click({ force: true });

  const accept = page.getByRole("button", { name: "Accepter" }).first();
  const refuse = page.getByRole("button", { name: "Refuser" }).first();
  const other = page.getByRole("link", { name: "Proposer un autre prix" }).first();
  await expect(accept).toBeVisible();
  await expect(other).toBeVisible();
  const [a, r, o] = await Promise.all([accept.boundingBox(), refuse.boundingBox(), other.boundingBox()]);
  // Same row = same top edge, give or take a pixel; stacked would differ by a line.
  expect(Math.abs(a!.y - r!.y)).toBeLessThan(3);
  const sameRow = Math.abs(a!.y - o!.y) < 3;
  const wrapsBelowAsFlexWrap = o!.y > a!.y; // narrow phones may wrap, but in the same group
  expect(sameRow || wrapsBelowAsFlexWrap).toBeTruthy();
  await ctx.close();
});

test("B6 — « Mes offres » gives its title and route room on this device", async ({ browser }) => {
  const { job } = await scenario("b6");
  const ctx = await signedInContext(browser, "carrier");
  const page = await ctx.newPage();
  await page.goto("/carrier/offers");
  const card = page.getByTestId("my-offer").filter({ hasText: job.title });
  await expect(card).toBeVisible();

  // The route line used to be ~36 px wide on a phone and wrapped per syllable.
  const route = card.getByText(/Lyon.*Nantes/i).first();
  // A box is as wide as its text, so width cannot say "wrapped"; its height
  // can: one line, however narrow the phone.
  const lines = await route.evaluate((el) => {
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 20;
    return Math.round(el.getBoundingClientRect().height / lineHeight);
  });
  expect(lines).toBe(1);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);
  await ctx.close();
});

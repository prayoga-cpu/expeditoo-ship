// Measures `/create` on a phone against docs/specs/create_redesign_spec.md §2.
// Needs a running build over the demo seed (`pnpm db:seed:demo`):
//   BASE=http://localhost:3005 node scripts/measure-create.mjs
// Exits 1 when a target fails. Local databases only: it signs in as a demo
// account and never publishes.
import { chromium } from "@playwright/test";

const BASE = process.env.BASE ?? "http://localhost:3005";
const EMAIL = process.env.DEMO_EMAIL ?? "camille@demo.expeditop.test";
const PASSWORD = process.env.DEMO_PASSWORD ?? "demo-expeditop-2026";
const SHOTS = process.env.SHOTS;
// GUEST=1 walks `/demande` with no session: no address book, every answer typed.
const GUEST = process.env.GUEST === "1";
const LIMIT = { what: 1266, when: 1266, where: 1266, budget: 844 };

const browser = await chromium.launch();
const failures = [];
const report = {};

async function open(width, scheme = "light") {
  const ctx = await browser.newContext({
    viewport: { width, height: 844 },
    deviceScaleFactor: 2,
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    colorScheme: scheme,
  });
  if (!GUEST) await ctx.request.post(`${BASE}/api/auth/sign-in/email`, { data: { email: EMAIL, password: PASSWORD } });
  const page = await ctx.newPage();
  page.taps = 0;
  await page.goto(`${BASE}${GUEST ? "/demande" : "/create"}`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-step]");
  return page;
}

const tap = async (page, locator) => {
  await locator.click();
  page.taps += 1;
};

/** What a step shows at rest. */
async function measure(page) {
  return page.evaluate(() => {
    const card = document.querySelector("[data-step]");
    const visible = (el) => el.getClientRects().length > 0;
    // A group of boxes (the seven weekdays) is one question, not seven.
    const fields = [...new Set(
      [...card.querySelectorAll("input:not([type=hidden]):not([type=file]):not([data-helper]), textarea, select, [role=combobox], [role=switch], [role=checkbox]")]
        .filter(visible)
        .map((el) => el.closest("[role=group], [role=radiogroup]") ?? el)
    )];
    const isRequired = (el) => {
      if (el.required || el.getAttribute("aria-required") === "true" || el.dataset.required !== undefined) return true;
      const named = el.getAttribute("aria-labelledby") && document.getElementById(el.getAttribute("aria-labelledby"));
      if (named && named.querySelector(".text-destructive")) return true;
      const id = el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      return Boolean(id && id.querySelector("[data-required], .text-destructive"));
    };
    const small = [...card.querySelectorAll("*:not(.maplibregl-map *)")].filter((el) => visible(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
      .map((el) => parseFloat(getComputedStyle(el).fontSize)).filter((px) => px < 12);
    const inputs = [...card.querySelectorAll("input:not([type=hidden]):not([type=file]):not([type=radio]):not([type=checkbox]), textarea")].filter(visible)
      .map((el) => parseFloat(getComputedStyle(el).fontSize)).filter((px) => px < 16);
    const primary = document.querySelector("[data-primary-action]");
    const rect = primary?.getBoundingClientRect();
    return {
      step: card.dataset.step,
      height: Math.round(card.getBoundingClientRect().height),
      optionalAtRest: fields.filter((el) => !isRequired(el)).length,
      optional: fields.filter((el) => !isRequired(el)).map((el) => el.id || el.getAttribute("aria-labelledby") || el.getAttribute("aria-label") || el.tagName.toLowerCase()),
      under12: small.length,
      inputsUnder16: inputs.length,
      primaryInView: Boolean(rect && rect.top >= 0 && rect.bottom <= innerHeight),
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
}

async function walk(page, record) {
  const note = async (name) => {
    const m = await measure(page);
    if (record) {
      report[m.step] = m;
      if (m.height > LIMIT[m.step]) failures.push(`${m.step}: ${m.height}px > ${LIMIT[m.step]}`);
      if (m.optionalAtRest > 3) failures.push(`${m.step}: ${m.optionalAtRest} optional fields at rest`);
      if (!m.primaryInView) failures.push(`${m.step}: primary action not in view`);
      if (m.under12) failures.push(`${m.step}: ${m.under12} text nodes under 12px`);
      if (m.inputsUnder16) failures.push(`${m.step}: ${m.inputsUnder16} inputs under 16px`);
    }
    if (m.overflow > 0) failures.push(`${m.step} @${page.viewportSize().width}: overflows by ${m.overflow}px`);
    if (SHOTS && record) await page.screenshot({ path: `${SHOTS}/create-${name}.png` });
    if (m.step !== name) failures.push(`expected step ${name}, on ${m.step}`);
  };
  const next = () => tap(page, page.locator("[data-primary-action]"));

  await note("what");
  await tap(page, page.locator("#title"));
  await page.fill("#title", "Fauteuil club en cuir");
  await tap(page, page.locator('label[for="weight-upTo30"]'));
  await tap(page, page.locator('label[for="size-m"]'));
  await next();

  await note("when");
  // The flexible window is filled in already: nothing to answer here.
  await next();

  // The address picker and its map load on this step: measured once they are in.
  await page.waitForSelector("#pickup-location-postal, #pickup-saved-address");
  await page.waitForSelector("#dropoff-location-postal, #dropoff-saved-address");
  await page.waitForTimeout(2500);
  await note("where");
  for (const [side, code, town] of [["pickup", "69003", "Lyon"], ["dropoff", "75011", "Paris"]]) {
    // The address book fills an end by itself for someone who has one.
    await page.waitForSelector(`#${side}-location-postal, #${side}-saved-address`);
    if (!(await page.locator(`#${side}-location-postal`).count())) continue;
    await tap(page, page.locator(`#${side}-location-postal`));
    await page.fill(`#${side}-location-postal`, code);
    // Leaving the postal code looks the town up; it is typed only if that fails.
    await page.locator(`#${side}-location-postal`).blur();
    const city = page.locator(`#${side}-location-city`);
    await city.evaluate((el) => new Promise((done) => {
      const until = Date.now() + 4000;
      (function poll() { el.value || Date.now() > until ? done() : setTimeout(poll, 100); })();
    }));
    if (!(await city.inputValue())) {
      await tap(page, city);
      await page.fill(`#${side}-location-city`, town);
    }
    const type = page.locator(`#${side}-location-type`);
    if (!(await type.textContent())?.trim() || /Sélectionner|Choisir/.test(await type.textContent())) {
      await tap(page, type);
      await tap(page, page.getByRole("option").first());
    }
  }
  await next();

  await note("budget");
  await tap(page, page.locator("#budgetEuros"));
  await page.fill("#budgetEuros", "120");
  // « Publier » would be the next tap; it is counted and never pressed.
  page.taps += 1;
  return page.taps;
}

const page = await open(390);
const taps = await walk(page, true).catch((error) => {
  failures.push(`walk stopped: ${error.message.split("\n")[0]}`);
  return null;
});
if (taps !== null && taps > 16) failures.push(`${taps} taps to « Publier » > 16`);
for (const width of [360, 430]) {
  const p = await open(width);
  await walk(p, false).catch((error) => failures.push(`@${width}: ${error.message.split("\n")[0]}`));
}
if (SHOTS) {
  const dark = await open(390, "dark");
  await dark.screenshot({ path: `${SHOTS}/create-what-dark.png` });
}
await browser.close();

console.log(JSON.stringify({ taps, steps: report }, null, 1));
if (failures.length) {
  console.error("FAILED\n- " + failures.join("\n- "));
  process.exit(1);
}
console.log("All /create targets pass.");

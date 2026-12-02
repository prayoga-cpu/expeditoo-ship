import { request, type APIRequestContext, type BrowserContext } from "@playwright/test";
import { readFileSync } from "node:fs";
import { ACCOUNTS, statePath, type Who } from "./accounts";

/**
 * API-side set-up for the device specs. The browser is what is under test; a
 * job and a bid are the *scenario*, so they are made through the same routes
 * the screens call, with the saved cookies of the demo accounts. Every call
 * sends `Origin` — Better Auth checks it whenever a cookie is present.
 */
export async function asApi(baseURL: string, who: Who): Promise<APIRequestContext> {
  return request.newContext({
    baseURL,
    storageState: statePath(who),
    extraHTTPHeaders: { origin: baseURL },
  });
}

/** A browser context already signed in as `who` (cookies replayed, not re-signed). */
export async function signedInContext(
  browser: import("@playwright/test").Browser,
  who: Who,
  options: Parameters<import("@playwright/test").Browser["newContext"]>[0] = {}
): Promise<BrowserContext> {
  return browser.newContext({ ...options, storageState: browser.browserType().name() === "webkit" ? insecureForLocalhost(statePath(who)) : statePath(who) });
}

/**
 * The server runs with \`NODE_ENV=production\`-style cookies (\`__Secure-\`,
 * \`Secure\`) even on http://localhost. Chromium treats localhost as a secure
 * context and keeps them (and refuses a `__Secure-` cookie *without* the flag, so
 * this runs for WebKit only); WebKit drops a Secure cookie over plain http, which
 * left every iPhone/Safari project on the sign-in page. The cookie keeps its
 * name and value (the server reads it by name), only the flag is lifted — and
 * only for an http base URL, never against a real deployment.
 */
function insecureForLocalhost(path: string) {
  const base = process.env.E2E_BASE_URL ?? "http://localhost:3000";
  const state = JSON.parse(readFileSync(path, "utf8")) as {
    cookies: Array<{ secure: boolean }>;
  };
  if (base.startsWith("https://")) return state as never;
  return { ...state, cookies: state.cookies.map((c) => ({ ...c, secure: false })) } as never;
}

const day = (offsetDays: number, hour: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
};

export interface JobHandle {
  id: string;
  title: string;
}

/** A published direct request, owned by `who`, with a fresh title per run. */
export async function createJob(
  api: APIRequestContext,
  label: string,
  budgetCents = 10_000
): Promise<JobHandle> {
  const title = `E2E ${label} ${Date.now().toString(36)}`;
  const res = await api.post("/api/listings", {
    data: {
      title,
      description: "",
      weightKg: 20,
      quantity: 1,
      pickup: { city: "Lyon", postalCode: "69001", address: "1 rue de la République", locationType: "house" },
      dropoff: { city: "Nantes", postalCode: "44000", address: "2 rue Crébillon", locationType: "house" },
      pickupFrom: day(5, 8),
      pickupUntil: day(5, 18),
      dropoffFrom: day(6, 8),
      dropoffUntil: day(6, 18),
      budgetCents,
      publish: true,
    },
  });
  if (!res.ok()) throw new Error(`createJob ${res.status()}: ${await res.text()}`);
  const body = await res.json();
  const listing = body.data?.listing ?? body.data;
  return { id: listing.id, title };
}

/** The carrier's first vehicle. */
export async function firstVehicleId(api: APIRequestContext): Promise<string> {
  const res = await api.get("/api/carrier/vehicles");
  if (!res.ok()) throw new Error(`vehicles ${res.status()}: ${await res.text()}`);
  const body = await res.json();
  const list = body.data?.vehicles ?? body.data?.items ?? body.data;
  return list[0].id;
}

/** A bid on `jobId`: one pickup slot on the job's day. */
export async function bid(
  api: APIRequestContext,
  jobId: string,
  priceCents: number
): Promise<{ id: string }> {
  const vehicleId = await firstVehicleId(api);
  const slotDay = day(5, 12).slice(0, 10);
  const res = await api.post(`/api/listings/${jobId}/offers`, {
    data: {
      vehicleId,
      priceCents,
      slots: [{ day: slotDay, slot: "morning" }],
      deliveryLeadDays: 1,
      tzOffset: -60,
      message: "Disponible ce jour-là.",
    },
  });
  if (!res.ok()) throw new Error(`bid ${res.status()}: ${await res.text()}`);
  const body = await res.json();
  return body.data?.offer ?? body.data;
}

export { ACCOUNTS };

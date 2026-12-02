import { request, type FullConfig } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { ACCOUNTS, DEMO_PASSWORD, statePath, type Who } from "./accounts";

/**
 * Signs every demo account in once, through the API, and saves the cookies.
 * Sign-in is rate-limited (the fifth in a window is refused, then it waits),
 * so specs load these instead of signing in per test; a saved session that is
 * still valid is reused. The `Origin` header is the base URL:
 * Better Auth checks it whenever a cookie is sent.
 */
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL ?? "http://localhost:3000";
  fs.mkdirSync(path.dirname(statePath("requester")), { recursive: true });

  for (const who of Object.keys(ACCOUNTS) as Who[]) {
    if (await stillSignedIn(baseURL, who)) continue;
    await signIn(baseURL, who);
  }
}

/** A saved session that the server still honours needs no new sign-in. */
async function stillSignedIn(baseURL: string, who: Who): Promise<boolean> {
  if (!fs.existsSync(statePath(who))) return false;
  const ctx = await request.newContext({ baseURL, storageState: statePath(who) });
  const res = await ctx.get("/api/auth/get-session");
  const body = res.ok() ? await res.json().catch(() => null) : null;
  await ctx.dispose();
  return Boolean(body?.user);
}

/** Sign in, waiting out the rate limit (`429` + `x-retry-after`) instead of failing. */
async function signIn(baseURL: string, who: Who) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const ctx = await request.newContext({ baseURL, extraHTTPHeaders: { origin: baseURL } });
    const res = await ctx.post("/api/auth/sign-in/email", {
      data: { email: ACCOUNTS[who], password: DEMO_PASSWORD },
    });
    if (res.ok()) {
      await ctx.storageState({ path: statePath(who) });
      await ctx.dispose();
      return;
    }
    const retryAfter = Number(res.headers()["x-retry-after"] ?? 65);
    const text = await res.text();
    await ctx.dispose();
    if (res.status() !== 429) {
      throw new Error(
        `Demo sign-in failed for ${who} (${res.status()}): ${text}\n` +
          `Is ${baseURL} serving a database seeded with \`pnpm db:seed:demo\`?`
      );
    }
    await new Promise((r) => setTimeout(r, (retryAfter + 2) * 1000));
  }
  throw new Error(`Demo sign-in for ${who} stayed rate-limited.`);
}

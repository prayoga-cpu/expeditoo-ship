import { defineConfig, devices } from "@playwright/test";

/**
 * The device matrix: one spec, every screen size and engine that matters to
 * the client (a Samsung phone, an iPhone, an iPad, three desktop engines).
 *
 *   pnpm test:devices                          # every project
 *   pnpm test:devices --project=galaxy-s24     # one device
 *   pnpm test:devices negotiation              # one spec, every device
 *
 * It is separate from `playwright.config.ts` on purpose: that suite predates
 * the driver-side pivot and fails at its own global setup (testing/README.md).
 * This one signs in the fictional demo accounts (`pnpm db:seed:demo`) through
 * the API once, and every spec reuses the saved cookies — sign-in is
 * rate-limited, so a context per test must not sign in again.
 *
 * Point it at a server whose database is a *scratch* one. `E2E_BASE_URL`
 * defaults to http://localhost:3000 — Better Auth trusts that origin; any other
 * port answers INVALID_ORIGIN unless it is in the trusted list.
 */
const locale = { locale: "fr-FR", timezoneId: "Europe/Paris" };

export default defineConfig({
  testDir: "./testing/devices",
  globalSetup: "./testing/devices/global-setup.ts",
  outputDir: "testing/results/devices",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 2,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { outputFolder: "testing/reports/devices", open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...locale,
  },
  projects: [
    // The client's phone is a Samsung Galaxy S26 — not in Playwright's list;
    // the S24 profile is the nearest Android Chrome one (360 × 780).
    { name: "galaxy-s24", use: { ...devices["Galaxy S24"], ...locale } },
    // The narrowest phone still in use: the floor for « no word per line ».
    {
      name: "small-320",
      use: { ...devices["Pixel 7"], viewport: { width: 320, height: 640 }, ...locale },
    },
    { name: "iphone-15", use: { ...devices["iPhone 15"], ...locale } },
    { name: "ipad-pro-11", use: { ...devices["iPad Pro 11"], ...locale } },
    { name: "desktop-chrome", use: { ...devices["Desktop Chrome"], ...locale } },
    { name: "desktop-safari", use: { ...devices["Desktop Safari"], ...locale } },
    // Launches on a normal terminal; inside Claude Code's macOS sandbox Firefox
    // never starts (plugin-container is refused a sandbox extension) and every
    // test waits out the 180 s launch timeout. Run it with --project=desktop-firefox
    // outside that sandbox.
    { name: "desktop-firefox", use: { ...devices["Desktop Firefox"], ...locale } },
  ],
});

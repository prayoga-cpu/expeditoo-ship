import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../../messages/en.json";
import fr from "../../../../messages/fr.json";

import { AccessSwitcher } from "../AccessSwitcher";
import { AccessModeProvider } from "@/lib/access-mode-context";
import type { CarrierApplication } from "@/features/app/carrier/api/carrier.api";

// Radix's menu opens on a pointer sequence jsdom cannot dispatch — clicking
// the trigger never reaches the portal (see radix-dialogs-in-jsdom in
// project memory, documented there for Dialog and equally true of
// DropdownMenu). Render already open via `defaultOpen` instead.
beforeEach(() => {
  window.HTMLElement.prototype.hasPointerCapture ??= () => false;
  window.HTMLElement.prototype.setPointerCapture ??= () => {};
  window.HTMLElement.prototype.releasePointerCapture ??= () => {};
  window.HTMLElement.prototype.scrollIntoView ??= () => {};
  window.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

const auth: { user: { roles: string[] } | null; isLoading: boolean } = {
  user: { roles: ["shipper"] },
  isLoading: false,
};

const push = vi.fn();
let application: CarrierApplication | null = null;

vi.mock("@/lib/auth-context", () => ({ useAuth: () => auth }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/features/app/carrier/hooks/useCarrier", () => ({
  useCarrierApplication: () => ({ data: application }),
}));

function renderWith(
  opts: { locale?: "en" | "fr"; messages?: typeof en | typeof fr; defaultOpen?: boolean } = {}
) {
  const { locale = "en", messages = en, defaultOpen } = opts;
  const onError = vi.fn<(error: Error) => void>();
  render(
    <NextIntlClientProvider locale={locale} messages={messages} onError={onError}>
      <AccessModeProvider>
        <AccessSwitcher defaultOpen={defaultOpen} />
      </AccessModeProvider>
    </NextIntlClientProvider>
  );
  return onError;
}

describe("AccessSwitcher", () => {
  beforeEach(() => {
    push.mockClear();
    application = null;
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("gives a single-mode account that does not drive a menu with the driver entry", () => {
    auth.user = { roles: ["shipper"] };
    auth.isLoading = false;

    renderWith({ defaultOpen: true });

    // The phone's bottom bar carries « Mes demandes » in the slot this entry
    // used to have, so the badge is the way in that is always on screen.
    expect(
      screen.getByRole("menuitem", { name: en.common.accessSwitcher.becomeDriver })
    ).toBeInTheDocument();
  });

  it.each([
    ["en", en, "I carry"],
    ["fr", fr, "Je transporte"],
  ] as const)("labels a driver-or-carrier account's badge in %s", (locale, messages, label) => {
    auth.user = { roles: ["shipper", "carrier"] };
    auth.isLoading = false;

    renderWith({ locale, messages });
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("has a clickable trigger for a multi-role account", () => {
    auth.user = { roles: ["shipper", "carrier", "admin"] };
    auth.isLoading = false;

    renderWith();

    // Defaults to Driver for someone who drives: the board is there, and the
    // back office is one click away in this very menu.
    expect(screen.getByText("I carry")).toBeInTheDocument();
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("offers a menu row per qualified mode, and no 'add' row once carrier is held", async () => {
    auth.user = { roles: ["shipper", "carrier", "admin"] };
    auth.isLoading = false;

    renderWith({ defaultOpen: true });

    expect(
      await screen.findByRole("menuitem", { name: "Admin" })
    ).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "I carry" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "I ship" })).toBeInTheDocument();
    expect(screen.queryByText("Become a driver")).not.toBeInTheDocument();
    expect(screen.queryByText("My driver application")).not.toBeInTheDocument();
  });

  // roles_spec.md §5.1: Admin mode used to land every staff role on
  // /admin/expedion, which the proxy opens to an admin alone.
  it.each([
    ["admin", "/admin/expedion"],
    ["operator", "/admin/bordereaux"],
    ["support", "/admin/support"],
    ["finance", "/admin/withdrawals"],
  ])("switching to Admin lands %s on %s", async (role, landing) => {
    auth.user = { roles: ["shipper", role] };
    auth.isLoading = false;
    window.localStorage.setItem("expeditoo-active-access", "user");

    renderWith({ defaultOpen: true });

    fireEvent.click(await screen.findByRole("menuitem", { name: "Admin" }));

    expect(push).toHaveBeenCalledWith(landing);
  });

  it("switching persists the choice and navigates to that mode's landing route", async () => {
    auth.user = { roles: ["shipper", "admin"] };
    auth.isLoading = false;

    renderWith({ defaultOpen: true });

    fireEvent.click(await screen.findByRole("menuitem", { name: "I ship" }));

    expect(window.localStorage.getItem("expeditoo-active-access")).toBe("user");
    expect(push).toHaveBeenCalledWith("/home");
  });

  // The reported bug: this row pushed to /carrier/application without leaving
  // Admin mode, and MainLayout bounced it straight back to the panel
  // (become_driver_spec.md §1.1). It now explains the path first; the
  // dialog's own button does the navigating (DriverOnboardingDialog.test.tsx,
  // use-application-nav.test.tsx).
  it("offers to become a driver when the account cannot drive, and opens the onboarding dialog rather than navigating", async () => {
    auth.user = { roles: ["shipper", "admin"] };
    auth.isLoading = false;

    renderWith({ defaultOpen: true });

    fireEvent.click(
      await screen.findByRole("menuitem", { name: "Become a driver" })
    );

    expect(
      await screen.findByRole("dialog", { name: "Become a driver" })
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("names the row after the application, with its status, once one exists", async () => {
    auth.user = { roles: ["shipper", "admin"] };
    auth.isLoading = false;
    application = { status: "under_review" } as CarrierApplication;

    renderWith({ defaultOpen: true });

    expect(
      // jsdom joins the label and the status span with no space; Chromium
      // reads "My driver application Under review".
      await screen.findByRole("menuitem", { name: /^My driver application\s*Under review$/ })
    ).toBeInTheDocument();
    expect(screen.queryByText("Become a driver")).not.toBeInTheDocument();
  });

  it("labels the row in French", async () => {
    auth.user = { roles: ["shipper", "admin"] };
    auth.isLoading = false;

    const onError = renderWith({ locale: "fr", messages: fr, defaultOpen: true });

    expect(
      await screen.findByRole("menuitem", { name: "Devenir chauffeur" })
    ).toBeInTheDocument();
    expect(onError.mock.calls.map(([e]) => e.message)).toEqual([]);
  });

  it("never offers to add admin access", async () => {
    auth.user = { roles: ["shipper", "carrier"] };
    auth.isLoading = false;

    renderWith({ defaultOpen: true });

    await screen.findByRole("menu");
    expect(screen.queryByText(/add admin/i)).not.toBeInTheDocument();
  });

  it("renders nothing while the session loads, or when there is none", () => {
    auth.user = null;
    auth.isLoading = true;
    const { container, rerender } = render(
      <NextIntlClientProvider locale="en" messages={en}>
        <AccessModeProvider>
          <AccessSwitcher />
        </AccessModeProvider>
      </NextIntlClientProvider>
    );
    expect(container).toBeEmptyDOMElement();

    auth.isLoading = false;
    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <AccessModeProvider>
          <AccessSwitcher />
        </AccessModeProvider>
      </NextIntlClientProvider>
    );
    expect(container).toBeEmptyDOMElement();
  });
});

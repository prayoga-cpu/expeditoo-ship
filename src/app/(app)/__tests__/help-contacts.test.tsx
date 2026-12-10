import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { mailbox } from "@/lib/app-url";

/**
 * `/help` and `/driver/help` printed `+1 (234) 567-890` and
 * `+1 (987) 654-321` — placeholder numbers, the second one labelled as a
 * 24/7 emergency line. There is no support phone. What remains must be a
 * channel somebody answers: the support mailbox and the in-app paths.
 */

vi.mock("next-intl", () => ({
  useTranslations: (namespace?: string) => (key: string) => `${namespace}.${key}`,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/app/feedback/ui/FeedbackRequestCard", () => ({
  FeedbackRequestCard: () => <div data-testid="feedback-card" />,
}));
vi.mock("@/features/app/messages/api/messages.api", () => ({
  messagesApi: { createSupportChat: vi.fn() },
}));

import HelpPage from "../(main)/profile/help/page";
import PublicHelpPage from "../../(marketing)/help/page";
import DriverHelpPage from "../driver/help/page";

const hrefs = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("a"), (a) => a.getAttribute("href") ?? "");

describe.each([
  ["/profile/help", HelpPage],
  ["/driver/help", DriverHelpPage],
])("%s", (_path, Page) => {
  it("offers no phone number", () => {
    const { container } = render(<Page />);

    expect(hrefs(container).filter((href) => href.startsWith("tel:"))).toEqual([]);
    expect(container).not.toHaveTextContent(/\+\d[\d ()-]{6,}/);
    expect(container).not.toHaveTextContent(/phoneSupport|emergency/);
  });

  it("keeps the support mailbox and the in-app request card", () => {
    const { container } = render(<Page />);

    expect(hrefs(container)).toContain(`mailto:${mailbox("support")}`);
    expect(container.querySelector("[data-testid='feedback-card']")).not.toBeNull();
  });
});

vi.mock("@/features/marketing/ui", () => ({
  LP_BODY: "",
  LP_CARD: "",
  LP_CONTAINER: "",
  LP_H3: "",
  MarketingPageShell: ({ title, children }: { title: string; children: React.ReactNode }) => (
    <main>
      <h1>{title}</h1>
      {children}
    </main>
  ),
}));

describe("/help, the public help centre", () => {
  it("marks up exactly the questions it prints, in order", () => {
    const { container } = render(<PublicHelpPage />);

    const ld = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!);
    expect(ld["@type"]).toBe("FAQPage");
    const marked = ld.mainEntity.map((q: { name: string }) => q.name);
    const printed = Array.from(container.querySelectorAll("summary h3"), (h) => h.textContent);
    expect(printed).toEqual(marked);
    // Every question the app's own help answers is answered here too.
    expect(marked).toEqual(
      expect.arrayContaining(["q1", "q2", "q3", "q4", "q5"].map((k) => `help.faq.${k}.question`))
    );
    expect(marked).toHaveLength(7);
  });

  it("needs no session: no request card, no chat, no phone, and a way to a person", () => {
    const { container } = render(<PublicHelpPage />);

    expect(container.querySelector("[data-testid='feedback-card']")).toBeNull();
    expect(container.querySelector("button")).toBeNull();
    expect(hrefs(container).filter((href) => href.startsWith("tel:"))).toEqual([]);
    expect(hrefs(container)).toEqual(
      expect.arrayContaining(["/contact", `mailto:${mailbox("support")}`, "/profile/help"])
    );
  });
});

describe("placeholder contact data", () => {
  const SRC = join(process.cwd(), "src");
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        return name === "__tests__" || name === "node_modules" ? [] : files(path);
      }
      return /\.tsx$/.test(name) ? [path] : [];
    });

  it("has no `tel:` link to a made-up number anywhere in the UI", () => {
    // A `tel:` built from data (`tel:${phone}`) is somebody's real number; a
    // literal one typed into a component is a placeholder until proven real.
    const offenders = files(SRC).filter((file) =>
      /href=["']tel:\+?\d/.test(readFileSync(file, "utf8"))
    );

    expect(offenders).toEqual([]);
  });
});

import { render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import fr from "../../../../messages/fr.json";
import { CorridorHub } from "../ui/CorridorHub";
import { CorridorPage } from "../ui/CorridorPage";
import type { CorridorDetail } from "@/server/dto/corridors.dto";

vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ isAuthenticated: false }) }));
vi.mock("@/components/providers/LocaleProvider", () => ({
  useLocale: () => ({ locale: "fr", setLocale: vi.fn(), isLoading: false }),
  LocaleProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("next-themes", () => ({ useTheme: () => ({ resolvedTheme: "light", setTheme: vi.fn() }) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/transport",
  useSearchParams: () => new URLSearchParams(),
}));

const wrap = (ui: React.ReactNode) => {
  const onError = vi.fn();
  const view = render(
    <NextIntlClientProvider locale="fr" messages={fr as never} onError={onError} timeZone="Europe/Paris">
      {ui}
    </NextIntlClientProvider>
  );
  return { ...view, onError };
};

const detail = (over: Partial<CorridorDetail> = {}): CorridorDetail => ({
  slug: "lyon-vers-nantes",
  from: { name: "Lyon", country: "FR" },
  to: { name: "Nantes", country: "FR" },
  requests: 6,
  openNow: 2,
  budget: { median: 12_000, min: 8_000, max: 30_000 },
  carriers: 3,
  latest: [
    {
      title: "CANAPÉ 3 PLACES",
      jobKind: "items",
      pickupCity: "LYON",
      pickupCountry: "FR",
      dropoffCity: "NANTES",
      dropoffCountry: "FR",
      pickupFrom: "2026-12-10T08:00:00.000Z",
      pickupUntil: "2026-12-10T18:00:00.000Z",
      isFlexible: false,
      weightKg: 40,
      movingSurfaceM2: null,
      movingVolumeM3: null,
    } as never,
  ],
  reverse: { slug: "nantes-vers-lyon", from: { name: "Nantes", country: "FR" }, to: { name: "Lyon", country: "FR" }, requests: 3, openNow: 0 },
  ...over,
});

describe("route page", () => {
  it("has one h1, the real numbers, the post button and a way to the opposite direction", () => {
    const { onError } = wrap(<CorridorPage corridor={detail()} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Transport Lyon → Nantes");
    expect(screen.getByText("demandes publiées ces 12 derniers mois").previousSibling).toHaveTextContent("6");
    expect(screen.getByText(/budget médian/).previousSibling?.textContent?.replace(/\s/g, " ")).toBe("120 €");
    expect(screen.getByText(/transporteurs vérifiés déclarent/).previousSibling).toHaveTextContent("3");
    expect(screen.getByRole("link", { name: /Publier ma demande/ })).toHaveAttribute("href", "/create?from=Lyon&to=Nantes");
    expect(screen.getByRole("link", { name: /Sens inverse/ })).toHaveAttribute("href", "/transport/nantes-vers-lyon");
    expect(onError).not.toHaveBeenCalled();
  });

  it("shows the open request as a sentence-cased town-to-town card that links nowhere", () => {
    wrap(<CorridorPage corridor={detail()} />);
    const card = screen.getByText("Canapé 3 places").closest("li")!;
    expect(within(card).getByText(/Lyon → Nantes/)).toBeInTheDocument();
    expect(card.querySelector("a")).toBeNull();
  });

  it("is silent about what it does not know", () => {
    wrap(<CorridorPage corridor={detail({ budget: null, carriers: null, latest: [], reverse: null, openNow: 0 })} />);
    expect(screen.queryByText(/budget médian/)).toBeNull();
    expect(screen.queryByText(/transporteur/i, { selector: "span" })).toBeNull();
    expect(screen.queryByText("Demandes ouvertes en ce moment")).toBeNull();
    expect(screen.queryByRole("link", { name: /Sens inverse/ })).toBeNull();
    expect(screen.getByText("demande ouverte aux offres")).toBeInTheDocument();
  });
});

describe("hub", () => {
  it("groups by departure and links each corridor", () => {
    wrap(
      <CorridorHub
        corridors={[
          { slug: "lyon-vers-nantes", from: { name: "Lyon", country: "FR" }, to: { name: "Nantes", country: "FR" }, requests: 5, openNow: 1 },
          { slug: "lyon-vers-paris", from: { name: "Lyon", country: "FR" }, to: { name: "Paris", country: "FR" }, requests: 3, openNow: 0 },
        ]}
      />
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 2, name: "Depuis Lyon" })).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Lyon → Paris/ })).toHaveAttribute("href", "/transport/lyon-vers-paris");
  });

  it("explains an empty hub and leads to posting a request", () => {
    wrap(<CorridorHub corridors={[]} />);
    expect(screen.getByText("Aucun trajet n'est encore listé")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Publier une demande" }).length).toBeGreaterThan(0);
  });
});

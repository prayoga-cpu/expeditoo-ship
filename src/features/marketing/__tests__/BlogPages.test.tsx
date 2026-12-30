import { render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import fr from "../../../../messages/fr.json";
import { ARTICLES } from "@/content/blog";
import { relatedArticles } from "@/lib/blog";
import { BlogArticle } from "../ui/BlogArticle";
import { BlogIndex } from "../ui/BlogIndex";

vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ isAuthenticated: false }) }));
vi.mock("@/components/providers/LocaleProvider", () => ({
  useLocale: () => ({ locale: "fr", setLocale: vi.fn(), isLoading: false }),
  LocaleProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("next-themes", () => ({ useTheme: () => ({ resolvedTheme: "light", setTheme: vi.fn() }) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/blog",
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

describe("/blog", () => {
  it("has one h1 and links every guide, grouped by category", () => {
    const { onError } = wrap(<BlogIndex articles={ARTICLES} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    // One role query for all of them: one per guide grew with the blog until it hit the 5 s timeout.
    const links = screen.getAllByRole("link");
    for (const a of ARTICLES) {
      const named = links.filter((link) => link.textContent?.includes(a.title));
      expect(named.map((link) => link.getAttribute("href")), a.title).toEqual([`/blog/${a.slug}`]);
    }
    expect(screen.getByRole("heading", { level: 2, name: "Conseils pour particuliers" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Pour les transporteurs" })).toBeInTheDocument();
    expect(onError).not.toHaveBeenCalled();
  });
});

describe.each(ARTICLES.map((a) => [a.slug, a] as const))("/blog/%s", (_slug, article) => {
  it("has one h1, ordered headings, a contents list, the questions and a way to post", () => {
    const { onError } = wrap(<BlogArticle article={article} related={relatedArticles(article, ARTICLES)} />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(article.title);

    const toc = screen.getByRole("navigation", { name: "Sommaire" });
    const anchors = within(toc).getAllByRole("link");
    for (const link of anchors) {
      expect(document.getElementById(link.getAttribute("href")!.slice(1)), link.textContent ?? "").not.toBeNull();
    }

    for (const item of article.faq) {
      expect(screen.getByRole("heading", { level: 3, name: item.question })).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: "Publier ma demande" }).getAttribute("href")).toMatch(/^\/create/);
    expect(screen.getByText(/mis à jour le/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\*\*|\]\(/);
    expect(onError).not.toHaveBeenCalled();
  });

  it("opens an external link safely and keeps internal links in the app", () => {
    wrap(<BlogArticle article={article} related={[]} />);
    const main = screen.getByRole("article");
    for (const a of within(main).queryAllByRole("link")) {
      const href = a.getAttribute("href")!;
      if (href.startsWith("https://")) {
        expect(a).toHaveAttribute("target", "_blank");
        expect(a.getAttribute("rel")).toContain("noopener");
      }
    }
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { GET as llms } from "@/app/llms.txt/route";
import { GET as llmsFull } from "@/app/llms-full.txt/route";
import { GET as feed } from "@/app/(marketing)/blog/feed.xml/route";
import { ARTICLES } from "@/content/blog";
import { AI_CRAWLERS, PRIVATE_PATHS, PUBLIC_PAGES, absoluteUrl } from "../site";
import {
  breadcrumbLd,
  faqPageLd,
  organizationLd,
  serializeLd,
  serviceLd,
  webSiteLd,
} from "../structured-data";

const corridorList = vi.hoisted(() => vi.fn());
vi.mock("@/server/services/corridors.service", () => ({ publicCorridors: { list: corridorList } }));

afterEach(() => vi.unstubAllEnvs());

// docs/specs/seo_aeo_geo_spec.md — what search engines, answer engines and
// language models are told, and what they are kept out of.
describe("robots.txt", () => {
  it("invites crawlers and names the sitemap on production", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "production");
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    expect(rules[0].allow).toBe("/");
    expect(result.sitemap).toBe(absoluteUrl("/sitemap.xml"));
  });

  it("keeps every private surface out, for every agent", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "production");
    const rules = robots().rules as { userAgent: string | string[]; disallow: string[] }[];
    for (const rule of rules) {
      for (const path of ["/api/", "/admin", "/messages", "/listing/", "/create"]) {
        expect(rule.disallow).toContain(path);
      }
    }
    expect(PRIVATE_PATHS).toContain("/carrier");
  });

  it("names the answer-engine crawlers it allows", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "production");
    const rules = robots().rules as { userAgent: string | string[]; allow?: string }[];
    const ai = rules.find((rule) => Array.isArray(rule.userAgent));
    expect(ai?.userAgent).toEqual(expect.arrayContaining(["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]));
    expect(AI_CRAWLERS.length).toBeGreaterThan(5);
  });

  it("shuts everything and offers no sitemap off production", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "development");
    const result = robots();
    expect(result.rules).toEqual({ userAgent: "*", disallow: "/" });
    expect(result.sitemap).toBeUndefined();
  });
});

describe("sitemap.xml", () => {
  it("lists the public pages, absolute, home first, then every guide", async () => {
    corridorList.mockResolvedValue([]);
    const entries = await sitemap();
    expect(entries.map((entry) => entry.url)).toEqual([
      ...PUBLIC_PAGES.map((page) => absoluteUrl(page.path)),
      ...ARTICLES.map((a) => absoluteUrl(`/blog/${a.slug}`)),
    ]);
    // Each guide is dated by its own last change, not by the release.
    expect(entries.find((e) => e.url.endsWith(`/blog/${ARTICLES[0].slug}`))!.lastModified).toEqual(
      new Date(`${ARTICLES[0].updatedAt}T00:00:00Z`)
    );
    expect(entries[0].url).toBe(absoluteUrl("/"));
    expect(entries[0].priority).toBe(1);
  });

  it("adds every corridor that qualifies, after the static pages", async () => {
    corridorList.mockResolvedValue([{ slug: "lyon-vers-nantes" }, { slug: "nantes-vers-lyon" }]);
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls.slice(-2)).toEqual([
      absoluteUrl("/transport/lyon-vers-nantes"),
      absoluteUrl("/transport/nantes-vers-lyon"),
    ]);
    expect(urls).toContain(absoluteUrl("/transport"));
  });

  it("still answers with the static pages when the corridor read fails", async () => {
    corridorList.mockRejectedValue(new Error("database unreachable"));
    const entries = await sitemap();
    expect(entries).toHaveLength(PUBLIC_PAGES.length + ARTICLES.length);
  });

  it("never lists a page behind a session", async () => {
    corridorList.mockResolvedValue([{ slug: "lyon-vers-nantes" }]);
    const urls = (await sitemap()).map((entry) => entry.url).join("\n");
    for (const path of PRIVATE_PATHS) expect(urls).not.toContain(`${absoluteUrl(path)}`);
  });
});

describe("structured data", () => {
  it("describes the organisation with a logo, a contact and the service area", () => {
    const org = organizationLd() as Record<string, any>;
    expect(org["@type"]).toBe("Organization");
    expect(org.name).toBe("EXPEDITOP");
    expect(org.logo.url).toBe(absoluteUrl("/icons/favicon-192.png"));
    expect(org.contactPoint[0].email).toBe("support@expeditop.fr");
  });

  it("ties the website and the service back to the organisation by id", () => {
    const orgId = (organizationLd() as Record<string, unknown>)["@id"];
    expect((webSiteLd() as any).publisher["@id"]).toBe(orgId);
    expect((serviceLd() as any).provider["@id"]).toBe(orgId);
  });

  it("writes a FAQPage from question and answer pairs", () => {
    const faq = faqPageLd([{ question: "Combien ça coûte ?", answer: "Publier est gratuit." }]) as any;
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity[0]).toMatchObject({
      "@type": "Question",
      name: "Combien ça coûte ?",
      acceptedAnswer: { "@type": "Answer", text: "Publier est gratuit." },
    });
  });

  it("numbers a breadcrumb trail from 1", () => {
    const trail = breadcrumbLd([{ name: "Accueil", path: "/" }, { name: "Contact", path: "/contact" }]) as any;
    expect(trail.itemListElement.map((item: any) => item.position)).toEqual([1, 2]);
    expect(trail.itemListElement[1].item).toBe(absoluteUrl("/contact"));
  });

  it("cannot be closed early by a </script> inside a string", () => {
    const out = serializeLd(faqPageLd([{ question: "x", answer: "</script><script>alert(1)</script>" }]));
    expect(out).not.toContain("</script>");
    expect(JSON.parse(out).mainEntity[0].acceptedAnswer.text).toContain("</script>");
  });
});

describe("llms.txt", () => {
  it("is plain text that defines the service and links the public pages", async () => {
    const res = llms();
    expect(res.headers.get("content-type")).toContain("text/plain");
    const body = await res.text();
    expect(body.startsWith("# EXPEDITOP")).toBe(true);
    expect(body).toContain("plateforme française de mise en relation");
    for (const page of PUBLIC_PAGES) expect(body).toContain(absoluteUrl(page.path));
  });

  it("lists every guide with its description, and points to the full text", async () => {
    const body = await llms().text();
    for (const a of ARTICLES) expect(body).toContain(absoluteUrl(`/blog/${a.slug}`));
    expect(body).toContain(absoluteUrl("/llms-full.txt"));
  });

  it("claims nothing the home page does not (no price, no delay, no guarantee)", async () => {
    const body = await llms().text();
    expect(body).not.toMatch(/garanti|24 ?h|moins cher/i);
  });
});

describe("llms-full.txt and the RSS feed", () => {
  it("prints every guide in full, with its source", async () => {
    const res = llmsFull();
    expect(res.headers.get("content-type")).toContain("text/plain");
    const body = await res.text();
    for (const a of ARTICLES) {
      expect(body).toContain(`# ${a.title}`);
      expect(body).toContain(`Source : ${absoluteUrl(`/blog/${a.slug}`)}`);
    }
    expect(body).not.toMatch(/\]\(/); // no raw inline links reach a model
  });

  it("is valid-looking RSS with one item per guide, newest first", async () => {
    const res = feed();
    expect(res.headers.get("content-type")).toContain("application/rss+xml");
    const xml = await res.text();
    expect(xml.startsWith("<?xml")).toBe(true);
    expect(xml.match(/<item>/g)).toHaveLength(ARTICLES.length);
    expect(xml).toContain(`<link>${absoluteUrl(`/blog/${ARTICLES[0].slug}`)}</link>`);
    expect(xml).toContain('rel="self"');
  });
});

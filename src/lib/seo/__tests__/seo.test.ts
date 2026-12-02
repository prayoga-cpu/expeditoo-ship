import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { GET as llms } from "@/app/llms.txt/route";
import { AI_CRAWLERS, PRIVATE_PATHS, PUBLIC_PAGES, absoluteUrl } from "../site";
import {
  breadcrumbLd,
  faqPageLd,
  organizationLd,
  serializeLd,
  serviceLd,
  webSiteLd,
} from "../structured-data";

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
  it("lists exactly the public pages, absolute, home first", () => {
    const entries = sitemap();
    expect(entries.map((entry) => entry.url)).toEqual(PUBLIC_PAGES.map((page) => absoluteUrl(page.path)));
    expect(entries[0].url).toBe(absoluteUrl("/"));
    expect(entries[0].priority).toBe(1);
  });

  it("never lists a page behind a session", () => {
    const urls = sitemap().map((entry) => entry.url).join("\n");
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

  it("claims nothing the home page does not (no price, no delay, no guarantee)", async () => {
    const body = await llms().text();
    expect(body).not.toMatch(/garanti|24 ?h|moins cher/i);
  });
});

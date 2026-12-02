import { ImageResponse } from "next/og";
import { articleBySlug } from "@/content/blog";
import { CATEGORY_LABELS } from "@/content/blog/types";
import { SITE_NAME } from "@/lib/seo/site";

/**
 * The share picture of one guide: its category and title on the brand's blue.
 * Drawn here, not stored, so it cannot drift from the article.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = articleBySlug(slug);
  if (!article) return new Response("Not found", { status: 404 });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #0A2A8C 0%, #0052FF 100%)",
          color: "white",
        }}
      >
        <div style={{ display: "flex", fontSize: 36, fontWeight: 800, letterSpacing: 2 }}>{SITE_NAME} · GUIDES</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 30, color: "rgba(255,255,255,0.8)" }}>
            {CATEGORY_LABELS[article.category].toUpperCase()}
          </div>
          <div style={{ display: "flex", fontSize: 64, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1.5 }}>
            {article.title}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "rgba(255,255,255,0.8)" }}>www.expeditop.fr/blog</div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}

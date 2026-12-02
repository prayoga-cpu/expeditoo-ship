import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/seo/site";

/**
 * The picture shown when a link to the site is shared (WhatsApp, LinkedIn,
 * Slack, X, iMessage) and used by search engines as the page's image. Drawn
 * here, not stored, so the tagline cannot drift from `SITE_TAGLINE`.
 */
export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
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
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: 26,
              background: "#0052FF",
              border: "3px solid rgba(255,255,255,0.35)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 48,
                background: "#08090B",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#0052FF",
                fontSize: 34,
                fontWeight: 900,
              }}
            >
              ›
            </div>
          </div>
          <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: 2 }}>{SITE_NAME}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, maxWidth: 980 }}>
            {SITE_TAGLINE}
          </div>
          <div style={{ fontSize: 32, color: "rgba(255,255,255,0.85)" }}>
            Publiez une demande gratuite · comparez les offres · payez à l’acceptation
          </div>
        </div>
        <div style={{ fontSize: 28, color: "rgba(255,255,255,0.8)" }}>www.expeditop.fr · France et Étranger</div>
      </div>
    ),
    size
  );
}

import { ImageResponse } from "next/og";

import { siteConfig } from "@/shared/config/site";

export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "linear-gradient(135deg, #0a1325 0%, #0f172a 55%, #1e3a8a 100%)",
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <svg width="88" height="44" viewBox="271.26 642.49 1457.49 715.01">
          <path fill="#7dd3fc" d="M271.26 911.7H1728.74V1088.3H271.26Z" />
          <path fill="#e8f0fe" d="M656.64 642.49H1728.74V819.09H656.64ZM656.64 1180.91H1728.74V1357.51H656.64Z" />
        </svg>
        <span style={{ fontSize: 34, fontWeight: 800, letterSpacing: "0.04em" }}>{siteConfig.name}</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 920 }}>
        <div style={{ fontSize: 60, fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.03em" }}>
          {siteConfig.tagline}
        </div>
        <div style={{ fontSize: 26, color: "#cbd5e1", lineHeight: 1.4 }}>{siteConfig.description}</div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, color: "#94a3b8" }}>
        <span>Genuine Auto Parts & Workshop Services</span>
        <span>{siteConfig.url.replace(/^https?:\/\//, "")}</span>
      </div>
    </div>,
    { ...size },
  );
}

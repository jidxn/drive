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
        background: "linear-gradient(135deg, #09090b 0%, #18181b 55%, #1e293b 100%)",
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 14,
            background: "#ef4444",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 30,
            fontWeight: 800,
          }}
        >
          M
        </div>
        <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-0.03em" }}>{siteConfig.name}</span>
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

import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 36,
        background: "#0a1325",
      }}
    >
      <svg width="124" height="62" viewBox="271.26 642.49 1457.49 715.01">
        <path fill="#7dd3fc" d="M271.26 911.7H1728.74V1088.3H271.26Z" />
        <path fill="#e8f0fe" d="M656.64 642.49H1728.74V819.09H656.64ZM656.64 1180.91H1728.74V1357.51H656.64Z" />
      </svg>
    </div>,
    { ...size },
  );
}

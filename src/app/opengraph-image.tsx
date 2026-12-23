import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/seo";

export const runtime = "edge";
export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          backgroundColor: "#06060B",
          backgroundImage:
            "radial-gradient(ellipse 68% 54% at 50% 0%, rgba(99, 102, 241, 0.34), transparent 72%), radial-gradient(ellipse 46% 40% at 88% 85%, rgba(123, 208, 255, 0.16), transparent 70%), radial-gradient(ellipse 46% 40% at 12% 85%, rgba(139, 92, 246, 0.18), transparent 70%)",
          color: "#E4E1EE",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Subtle hairline top rim */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 120,
            right: 120,
            height: 2,
            background:
              "linear-gradient(90deg, transparent, rgba(195, 192, 255, 0.65), rgba(123, 208, 255, 0.5), transparent)",
          }}
        />

        {/* Brand header */}
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background:
                "linear-gradient(135deg, #3730A3 0%, #6366F1 55%, #C3C0FF 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              fontWeight: 800,
              color: "#FFFFFF",
              boxShadow: "0 0 36px rgba(99, 102, 241, 0.45)",
            }}
          >
            D
          </div>
          <div
            style={{
              fontSize: 30,
              fontWeight: 700,
              letterSpacing: "-0.02em",
              color: "#FFFFFF",
            }}
          >
            {SITE_NAME}
          </div>
          <div
            style={{
              marginLeft: "auto",
              padding: "8px 18px",
              borderRadius: 9999,
              border: "1px solid rgba(195, 192, 255, 0.28)",
              backgroundColor: "rgba(17, 17, 26, 0.85)",
              fontSize: 16,
              color: "#C3C0FF",
              letterSpacing: "0.02em",
            }}
          >
            AI Design-to-Code Canvas
          </div>
        </div>

        {/* Main headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 66,
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: "-0.035em",
              color: "#FFFFFF",
              maxWidth: 960,
            }}
          >
            Sketch on an infinite canvas. Ship real code.
          </div>
          <div
            style={{
              fontSize: 25,
              lineHeight: 1.4,
              color: "#9E9CB0",
              maxWidth: 820,
            }}
          >
            Draw wireframes, annotate live UIs, extract design systems, and export clean React, Tailwind, and HTML in seconds.
          </div>
        </div>

        {/* Footer tags */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255, 255, 255, 0.08)",
            paddingTop: 24,
            fontSize: 17,
            color: "#918FA1",
          }}
        >
          <div style={{ display: "flex", gap: 28 }}>
            <span style={{ color: "#C7C4D8" }}>Wireframe → React</span>
            <span style={{ color: "#C7C4D8" }}>Visual Annotations</span>
            <span style={{ color: "#C7C4D8" }}>Design Systems</span>
          </div>
          <span style={{ color: "#7BD0FF", fontWeight: 600 }}>drawply.app</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

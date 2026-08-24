import { ImageResponse } from "next/og";

// Image metadata
export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

// Image generation
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0f0f11",
          borderRadius: "40px",
        }}
      >
        <div
          style={{
            width: "128px",
            height: "128px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(135deg, #fb7185 0%, #e11d48 100%)",
            borderRadius: "32px",
          }}
        >
          <svg
            width="64"
            height="64"
            viewBox="0 0 24 24"
            fill="white"
            style={{ marginLeft: "6px" }}
          >
            <polygon points="6 3 20 12 6 21 6 3" />
          </svg>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

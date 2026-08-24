import { ImageResponse } from "next/og";

// Image metadata
export const size = {
  width: 32,
  height: 32,
};
export const contentType = "image/png";

// Image generation
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #fb7185 0%, #e11d48 100%)",
          borderRadius: "8px",
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="white"
          style={{ marginLeft: "2px" }}
        >
          <polygon points="6 3 20 12 6 21 6 3" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}

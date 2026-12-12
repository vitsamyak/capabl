import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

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
          backgroundColor: "#0B0B0B",
          borderRadius: 36,
          border: "2px solid #292929",
        }}
      >
        <svg
          width="116"
          height="116"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M 22.9 8.6 A 10.5 10.5 0 1 0 22.9 23.4"
            stroke="#F5F3EE"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
          <path
            d="M 19.8 11.5 A 6.2 6.2 0 1 0 19.8 20.5"
            stroke="#C6B99F"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M 12.5 19.2 L 16.5 15.6 L 24.6 12.8"
            stroke="#C6B99F"
            strokeWidth="1.55"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12.5" cy="19.2" r="1.55" fill="#F5F3EE" />
          <circle cx="16.5" cy="15.6" r="1.85" fill="#C6B99F" />
          <circle cx="24.6" cy="12.8" r="2.4" fill="#C6B99F" />
        </svg>
      </div>
    ),
    { ...size }
  );
}

import { ImageResponse } from "next/og";

export const alt = "CAPABL — Turn Potential Into Proof.";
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
          backgroundColor: "#0B0B0B",
          padding: "72px 80px",
          color: "#F5F3EE",
          border: "1px solid #292929",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div
            style={{
              width: 72,
              height: 72,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 16,
              backgroundColor: "#141414",
              border: "1px solid #292929",
            }}
          >
            <svg
              width="48"
              height="48"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M 22.9 8.6 A 10.5 10.5 0 1 0 22.9 23.4"
                stroke="#F5F3EE"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M 19.8 11.5 A 6.2 6.2 0 1 0 19.8 20.5"
                stroke="#C6B99F"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <path
                d="M 12.5 19.2 L 16.5 15.6 L 24.6 12.8"
                stroke="#C6B99F"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12.5" cy="19.2" r="1.45" fill="#F5F3EE" />
              <circle cx="16.5" cy="15.6" r="1.75" fill="#C6B99F" />
              <circle cx="24.6" cy="12.8" r="2.25" fill="#C6B99F" />
            </svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontSize: 36,
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: "#F5F3EE",
              }}
            >
              CAPABL
            </div>
            <div
              style={{
                fontSize: 16,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "#C6B99F",
                marginTop: 4,
              }}
            >
              Professional Digital Twin
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              color: "#F5F3EE",
            }}
          >
            Turn Potential Into Proof.
          </div>
          <div
            style={{
              fontSize: 26,
              lineHeight: 1.4,
              color: "#999999",
              maxWidth: 920,
            }}
          >
            Evidence-backed capability profiles synthesized from resumes, GitHub
            work, coding challenges, and AI technical interviews.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #292929",
            paddingTop: 24,
            fontSize: 18,
            color: "#999999",
          }}
        >
          <span>Verified Engineering Proof • Skill Analytics • Career Roadmap</span>
          <span style={{ color: "#C6B99F" }}>CAPABL</span>
        </div>
      </div>
    ),
    { ...size }
  );
}

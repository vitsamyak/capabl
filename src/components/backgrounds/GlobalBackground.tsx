import * as React from "react";

/**
 * Shared global ambient textured charcoal & warm champagne backdrop layer.
 * Mounted once at RootLayout with pointer-events disabled and fixed viewport coverage
 * so the subtle grain and top champagne illumination persist smoothly across all routes.
 */
export function GlobalBackground() {
  return (
    <div
      data-slot="global-background"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0B0B0B] select-none"
    >
      <div
        className="absolute inset-0 bg-cover bg-top bg-no-repeat opacity-[0.88]"
        style={{
          backgroundImage: "url('/images/capabl-ambient-bg.jpg')",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: [
            "radial-gradient(68% 42% at 50% -4%, rgba(198, 185, 159, 0.11) 0%, rgba(11, 11, 11, 0) 68%)",
            "linear-gradient(180deg, rgba(11, 11, 11, 0.12) 0%, rgba(11, 11, 11, 0.48) 55%, rgba(11, 11, 11, 0.84) 100%)",
          ].join(", "),
        }}
      />
    </div>
  );
}

export interface SecurityHeaderEntry {
  key: string;
  value: string;
}

export function buildContentSecurityPolicy(): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self'",
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com https://github.com",
    "object-src 'none'",
  ].join("; ");
}

export function isCspEnforced(
  env: Record<string, string | undefined> = process.env
): boolean {
  return env.CSP_ENFORCE === "true";
}

export function buildSecurityHeaders(
  env: Record<string, string | undefined> = process.env
): SecurityHeaderEntry[] {
  const cspHeaderName = isCspEnforced(env)
    ? "Content-Security-Policy"
    : "Content-Security-Policy-Report-Only";

  return [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), geolocation=(), payment=(), microphone=(self)",
    },
    {
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    },
    { key: "X-DNS-Prefetch-Control", value: "off" },
    { key: cspHeaderName, value: buildContentSecurityPolicy() },
  ];
}

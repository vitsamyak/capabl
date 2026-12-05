import { NextResponse } from "next/server";

function safeOrigin(urlLike: string | null | undefined): string | null {
  if (!urlLike) return null;
  try {
    return new URL(urlLike).origin;
  } catch {
    return null;
  }
}

export function validateRequestOrigin(req: Request): {
  valid: boolean;
  reason?: string;
} {
  const secFetchSite = req.headers.get("sec-fetch-site")?.toLowerCase();
  if (secFetchSite === "cross-site") {
    return { valid: false, reason: "Cross-site fetch rejected" };
  }

  const originHeader = req.headers.get("origin");
  const refererHeader = req.headers.get("referer");
  const candidateOrigin = safeOrigin(originHeader) ?? safeOrigin(refererHeader);

  if (!originHeader && !refererHeader) {
    // Non-browser API/test clients omit Origin & Referer unless cross-site Fetch metadata is set
    return { valid: true };
  }

  if (!candidateOrigin) {
    return { valid: false, reason: "Malformed Origin or Referer header" };
  }

  const allowedOrigins = new Set<string>();
  const requestHost =
    req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    req.headers.get("host")?.trim();

  if (requestHost) {
    const forwardedProto = req.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim();
    if (forwardedProto) {
      allowedOrigins.add(`${forwardedProto}://${requestHost}`);
    }
    allowedOrigins.add(`https://${requestHost}`);
    allowedOrigins.add(`http://${requestHost}`);
  }

  const reqUrlOrigin = safeOrigin(req.url);
  if (reqUrlOrigin) {
    allowedOrigins.add(reqUrlOrigin);
  }

  const authOrigin = safeOrigin(process.env.AUTH_URL ?? process.env.NEXTAUTH_URL);
  if (authOrigin) {
    allowedOrigins.add(authOrigin);
  }

  if (allowedOrigins.has(candidateOrigin)) {
    return { valid: true };
  }

  return {
    valid: false,
    reason: `Origin ${candidateOrigin} does not match trusted host`,
  };
}

export function invalidOriginResponse() {
  return NextResponse.json(
    { error: "Cross-origin request rejected", code: "INVALID_ORIGIN" },
    { status: 403 }
  );
}

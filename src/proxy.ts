import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const PROTECTED_EXACT = ["/twin"];
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/assessments",
  "/arena",
  "/interview",
  "/analytics",
  "/roadmap",
  "/settings",
  "/onboarding",
];

export function isProtectedPath(pathname: string): boolean {
  if (PROTECTED_EXACT.includes(pathname)) {
    return true;
  }
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function hasCookiePrefix(request: NextRequest, prefix: string): boolean {
  return request.cookies
    .getAll()
    .some((c) => c.name === prefix || c.name.startsWith(`${prefix}.`));
}

async function resolveSessionToken(request: NextRequest, secret: string | undefined) {
  const hasSecureCookie = hasCookiePrefix(request, "__Secure-authjs.session-token");
  const hasPlainCookie = hasCookiePrefix(request, "authjs.session-token");
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const inferredSecure =
    forwardedProto === "https" || request.nextUrl.protocol === "https:";

  if (hasSecureCookie) {
    const secureToken = await getToken({
      req: request,
      secret,
      secureCookie: true,
    });
    if (secureToken) return secureToken;
  }

  if (hasPlainCookie) {
    const plainToken = await getToken({
      req: request,
      secret,
      secureCookie: false,
    });
    if (plainToken) return plainToken;
  }

  return getToken({
    req: request,
    secret,
    secureCookie: inferredSecure,
  });
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (!isProtectedPath(pathname)) {
    return NextResponse.next();
  }

  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  const token = await resolveSessionToken(request, secret);

  if (!token || token.revoked || !token.sub) {
    const authUrl = new URL("/auth", request.url);
    authUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(authUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/twin",
    "/assessments/:path*",
    "/arena/:path*",
    "/interview/:path*",
    "/analytics/:path*",
    "/roadmap/:path*",
    "/settings/:path*",
    "/onboarding/:path*",
  ],
};

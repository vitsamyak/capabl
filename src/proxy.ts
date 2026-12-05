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

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isProtectedPath(pathname)) {
    return NextResponse.next();
  }

  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  const token = await getToken({
    req: request,
    secret,
    secureCookie: request.nextUrl.protocol === "https:",
  });

  if (!token || token.revoked || !token.sub) {
    const authUrl = new URL("/auth", request.url);
    authUrl.searchParams.set("callbackUrl", pathname);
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

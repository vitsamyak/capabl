import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export interface DemoIdentityShape {
  isDemo?: boolean | null;
  role?: string | null;
}

export function isDemoUser(user: DemoIdentityShape | null | undefined): boolean {
  if (!user) return false;
  return Boolean(user.isDemo) || user.role === "judge_demo";
}

export function demoForbiddenResponse(
  message = "This action is disabled in Judge Demo Mode to protect shared demonstration integrity."
) {
  return NextResponse.json(
    { error: message, code: "DEMO_ACCOUNT_RESTRICTED" },
    { status: 403 }
  );
}

export function adminForbiddenResponse() {
  return NextResponse.json(
    { error: "Administrative privileges required.", code: "ADMIN_REQUIRED" },
    { status: 403 }
  );
}

export async function getUserIsolationState(userId: string) {
  if (typeof db.user?.findUnique !== "function") {
    return null;
  }
  return db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      isDemo: true,
      role: true,
    },
  });
}

export async function requireNonDemoUser(
  userId: string,
  sessionUser?: DemoIdentityShape | null
) {
  if (isDemoUser(sessionUser)) {
    return { allowed: false as const, response: demoForbiddenResponse() };
  }
  if (typeof db.user?.findUnique !== "function") {
    return { allowed: true as const, user: null };
  }
  const user = await getUserIsolationState(userId);
  if (!user) {
    return {
      allowed: false as const,
      response: NextResponse.json({ error: "User not found" }, { status: 404 }),
    };
  }
  if (isDemoUser(user)) {
    return { allowed: false as const, response: demoForbiddenResponse() };
  }
  return { allowed: true as const, user };
}

export async function requireAdminUser(userId: string | null | undefined) {
  if (!userId) {
    return {
      allowed: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  const user = await getUserIsolationState(userId);
  if (!user || isDemoUser(user) || user.role !== "admin") {
    return { allowed: false as const, response: adminForbiddenResponse() };
  }
  return { allowed: true as const, user };
}

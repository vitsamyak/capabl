import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { buildTwinDashboardData } from "@/lib/twin/engine";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const snapshot = await buildTwinDashboardData(session.user.id);
  if (!snapshot) {
    return NextResponse.json({ error: "Twin not found" }, { status: 404 });
  }

  return NextResponse.json(snapshot);
}

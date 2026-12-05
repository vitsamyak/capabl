import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { buildCareerAnalytics } from "@/lib/analytics/engine";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const analytics = await buildCareerAnalytics(session.user.id);
    if (!analytics) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }
    return NextResponse.json(analytics);
  } catch {
    return NextResponse.json(
      { error: "Unable to compute career analytics right now." },
      { status: 500 }
    );
  }
}

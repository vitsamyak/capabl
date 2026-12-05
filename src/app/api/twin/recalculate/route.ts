import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { recalculateDigitalTwin } from "@/lib/twin/engine";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const snapshot = await recalculateDigitalTwin(session.user.id);
  if (!snapshot) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json(snapshot);
}

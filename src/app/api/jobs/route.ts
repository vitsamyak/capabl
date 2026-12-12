import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getWorkspaceJobFeed } from "@/lib/jobs/runner";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const feed = await getWorkspaceJobFeed(session.user.id);
    return NextResponse.json(feed);
  } catch {
    return NextResponse.json(
      { error: "Unable to check update status right now." },
      { status: 500 }
    );
  }
}

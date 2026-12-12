import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getWorkspaceJobById } from "@/lib/jobs/runner";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const job = await getWorkspaceJobById(session.user.id, id);
  if (!job) {
    return NextResponse.json({ error: "Update job not found" }, { status: 404 });
  }

  return NextResponse.json({ job });
}

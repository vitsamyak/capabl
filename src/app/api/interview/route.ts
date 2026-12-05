import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [sessions, user] = await Promise.all([
      db.interviewSession.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
        take: 25,
        include: {
          turns: {
            orderBy: { createdAt: "asc" },
          },
        },
      }),
      db.user.findUnique({
        where: { id: session.user.id },
        select: { targetRole: true },
      }),
    ]);

    return NextResponse.json({
      sessions,
      targetRole: user?.targetRole || "Senior Full-Stack Engineer",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load interview sessions right now." },
      { status: 500 }
    );
  }
}

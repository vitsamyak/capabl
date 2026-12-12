import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  getRunnableBankStats,
  runResumableDsaIngestion,
} from "@/lib/dsa/ingest";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import { requireAdminUser } from "@/lib/security/demo-guard";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";

export const maxDuration = 300;

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [latestJob, bankStats] = await Promise.all([
    db.problemSyncJob.findFirst({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        sourceKey: true,
        status: true,
        cursorOffset: true,
        fetchedCount: true,
        insertedCount: true,
        updatedCount: true,
        skippedDuplicates: true,
        errorCount: true,
        startedAt: true,
        finishedAt: true,
      },
    }),
    getRunnableBankStats(),
  ]);

  return NextResponse.json({
    latestJob,
    catalog: bankStats,
  });
}

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminCheck = await requireAdminUser(session.user.id);
  if (!adminCheck.allowed) {
    return adminCheck.response;
  }

  const limitCheck = await enforceRateLimit({
    req,
    policy: RATE_LIMIT_POLICIES.aiSynthesis,
    userId: session.user.id,
  });
  if (!limitCheck.allowed) {
    return rateLimitResponse(limitCheck);
  }

  const summary = await runResumableDsaIngestion({
    maxTacoBatches: 10,
  });

  return NextResponse.json({ sync: summary });
}

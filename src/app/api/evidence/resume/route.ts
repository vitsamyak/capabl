import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { extractStructuredResume, structuredResumeSchema } from "@/lib/ai/resume-extractor";
import { touchUserEvidenceTimestamp } from "@/lib/jobs/runner";
import { triggerContinuousProfileSync } from "@/lib/roadmap/engine";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";
import {
  parseResumeBuffer,
  ResumeValidationError,
} from "@/lib/parsers/resume";

export const maxDuration = 60;

const resumeApprovalSchema = z.object({
  artifactId: z.string().trim().min(4).max(80),
  structured: structuredResumeSchema,
  applyToProfile: z.boolean().default(true),
});

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const limitCheck = await enforceRateLimit({
    req,
    policy: RATE_LIMIT_POLICIES.resumeUpload,
    userId,
  });
  if (!limitCheck.allowed) {
    return rateLimitResponse(limitCheck);
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { error: "Please upload a valid PDF or DOCX resume under 4MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parseResumeBuffer({
      name: file.name || "resume.pdf",
      mimeType: file.type || "",
      buffer,
    });

    const extraction = await extractStructuredResume(parsed.text);
    const parsedAt = new Date();

    const aiStatus = extraction.ok ? "pending_review" : "unavailable";
    const aiProvider = extraction.ok ? extraction.provider : "none";
    const aiModel = extraction.ok ? extraction.model : null;

    const artifact = await db.$transaction(async (tx) => {
      await tx.evidenceArtifact.deleteMany({
        where: { userId, type: "resume" },
      });

      const created = await tx.evidenceArtifact.create({
        data: {
          userId,
          type: "resume",
          title: parsed.fileName,
          subtitle: `${parsed.format.toUpperCase()} • ${parsed.charCount} chars read`,
          verified: false,
          aiStatus,
          aiProvider,
          aiModel,
          metadata: {
            format: parsed.format,
            fileName: parsed.fileName,
            charCount: parsed.charCount,
            preview: parsed.preview,
            extractedText: parsed.text,
            reviewStatus: aiStatus,
            ...(extraction.ok ? { structured: extraction.data } : {}),
            ...(!extraction.ok ? { aiError: extraction.message } : {}),
          } as unknown as Prisma.InputJsonValue,
        },
        select: {
          id: true,
          type: true,
          title: true,
          subtitle: true,
          sourceUrl: true,
          metadata: true,
          verified: true,
          aiStatus: true,
          aiProvider: true,
          aiModel: true,
          createdAt: true,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          resumeFileName: parsed.fileName,
          resumeParsedAt: parsedAt,
        },
      });

      return created;
    });

    await touchUserEvidenceTimestamp(userId);
    await triggerContinuousProfileSync(userId, {
      kind: "resume_uploaded",
      title: `Resume Uploaded: ${parsed.fileName}`,
      description: extraction.ok
        ? `Read ${parsed.format.toUpperCase()} resume (${parsed.charCount} chars). Ready for your review before saving details.`
        : `Saved ${parsed.format.toUpperCase()} resume file (${parsed.charCount} chars). AI detail extraction unavailable.`,
      scoreDelta: 0,
    });

    return NextResponse.json(
      {
        resumeFileName: parsed.fileName,
        resumeParsedAt: parsedAt.toISOString(),
        charCount: parsed.charCount,
        preview: parsed.preview,
        aiStatus,
        aiProvider,
        aiModel,
        ...(extraction.ok ? { structured: extraction.data } : { aiWarning: extraction.message }),
        artifact,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof ResumeValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not process your resume file. Please try again." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  try {
    const body = await req.json();
    const parsed = resumeApprovalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check your edited resume fields.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const existing = await db.evidenceArtifact.findFirst({
      where: {
        id: parsed.data.artifactId,
        userId,
        type: "resume",
      },
      select: {
        id: true,
        metadata: true,
        aiProvider: true,
        aiModel: true,
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Uploaded resume could not be found." },
        { status: 404 }
      );
    }

    const prevMeta =
      existing.metadata && typeof existing.metadata === "object"
        ? (existing.metadata as Record<string, unknown>)
        : {};

    const nextStructured = parsed.data.structured;

    const updated = await db.$transaction(async (tx) => {
      const artifact = await tx.evidenceArtifact.update({
        where: { id: existing.id },
        data: {
          aiStatus: "approved",
          metadata: {
            ...prevMeta,
            structured: nextStructured,
            reviewStatus: "approved",
            approvedAt: new Date().toISOString(),
          } as unknown as Prisma.InputJsonValue,
        },
        select: {
          id: true,
          type: true,
          title: true,
          subtitle: true,
          sourceUrl: true,
          metadata: true,
          verified: true,
          aiStatus: true,
          aiProvider: true,
          aiModel: true,
          createdAt: true,
        },
      });

      if (parsed.data.applyToProfile) {
        const userRecord = await tx.user.findUnique({
          where: { id: userId },
          select: { selectedSkills: true },
        });
        const mergedSkills = Array.from(
          new Set([
            ...(userRecord?.selectedSkills ?? []),
            ...nextStructured.skillClaims.map((s) => s.name),
          ])
        ).slice(0, 30);

        const primaryEdu = nextStructured.education[0];
        await tx.user.update({
          where: { id: userId },
          data: {
            ...(primaryEdu
              ? {
                  educationInstitution: primaryEdu.institution,
                  educationDegree: primaryEdu.degree || undefined,
                  graduationYear: primaryEdu.graduationYear || undefined,
                }
              : {}),
            selectedSkills: mergedSkills,
          },
        });
      }

      return artifact;
    });

    await touchUserEvidenceTimestamp(userId);
    await triggerContinuousProfileSync(userId, {
      kind: "resume_approved",
      title: "Resume Details Confirmed",
      description: `Saved reviewed background details (${nextStructured.experience.length} roles, ${nextStructured.projects.length} projects, ${nextStructured.skillClaims.length} skills).`,
      scoreDelta: 0,
    });

    return NextResponse.json({
      approved: true,
      artifact: updated,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not save your reviewed resume details." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  await db.$transaction(async (tx) => {
    await tx.evidenceArtifact.deleteMany({
      where: { userId, type: "resume" },
    });
    await tx.user.update({
      where: { id: userId },
      data: {
        resumeFileName: null,
        resumeParsedAt: null,
      },
    });
  });

  await touchUserEvidenceTimestamp(userId);
  await triggerContinuousProfileSync(userId, {
    kind: "resume_removed",
    title: "Resume Removed",
    description: "Removed uploaded resume and updated your Digital Twin.",
    scoreDelta: 0,
  });

  return NextResponse.json({ deleted: true });
}

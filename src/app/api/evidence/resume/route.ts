import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { triggerContinuousProfileSync } from "@/lib/roadmap/engine";
import {
  parseResumeBuffer,
  ResumeValidationError,
} from "@/lib/parsers/resume";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { error: "Upload a valid PDF or DOCX resume under 10MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parseResumeBuffer({
      name: file.name || "resume.pdf",
      mimeType: file.type || "",
      buffer,
    });

    const parsedAt = new Date();

    const artifact = await db.$transaction(async (tx) => {
      await tx.evidenceArtifact.deleteMany({
        where: { userId, type: "resume" },
      });

      const created = await tx.evidenceArtifact.create({
        data: {
          userId,
          type: "resume",
          title: parsed.fileName,
          subtitle: `${parsed.format.toUpperCase()} • ${parsed.charCount} chars extracted`,
          verified: false,
          metadata: {
            format: parsed.format,
            fileName: parsed.fileName,
            charCount: parsed.charCount,
            preview: parsed.preview,
            extractedText: parsed.text,
          },
        },
        select: {
          id: true,
          type: true,
          title: true,
          subtitle: true,
          sourceUrl: true,
          metadata: true,
          verified: true,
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

    await triggerContinuousProfileSync(userId, {
      kind: "resume_uploaded",
      title: `Resume Updated: ${parsed.fileName}`,
      description: `Parsed ${parsed.format.toUpperCase()} resume (${parsed.charCount} chars) and synced Digital Twin.`,
      scoreDelta: 1,
    });

    return NextResponse.json(
      {
        resumeFileName: parsed.fileName,
        resumeParsedAt: parsedAt.toISOString(),
        charCount: parsed.charCount,
        preview: parsed.preview,
        artifact,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof ResumeValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to ingest resume file." },
      { status: 500 }
    );
  }
}

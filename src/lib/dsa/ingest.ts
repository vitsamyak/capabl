import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  computeProblemContentHash,
  ensureProblemSourcesSeeded,
  getAuditedSource,
  validateQualifiedRunnableProblem,
  type CanonicalCandidateProblem,
} from "@/lib/dsa/licensing";
import { normalizeRawTopicTags } from "@/lib/dsa/topics";
import { fetchAtCoderMetadataCatalog } from "@/lib/dsa/sources/atcoder";
import {
  fetchCodeforcesEnrichmentMap,
  type CodeforcesEnrichmentEntry,
} from "@/lib/dsa/sources/codeforces";
import { fetchExercismCandidateProblems } from "@/lib/dsa/sources/exercism";
import { fetchMbppCandidateProblems } from "@/lib/dsa/sources/mbpp";
import { fetchTacoVerifiedBatch } from "@/lib/dsa/sources/taco";

export interface IngestionRunSummary {
  syncJobId: string;
  status: "completed" | "failed";
  fetchedCount: number;
  insertedCount: number;
  updatedCount: number;
  skippedDuplicates: number;
  excludedByLicense: number;
  excludedByQuality: number;
  metadataOnlyCount: number;
  totalsByDifficulty: {
    Easy: number;
    Medium: number;
    totalRunnable: number;
  };
  totalsBySource: Array<{ sourceKey: string; count: number }>;
  error?: string;
}

async function resolveUniqueSlug(
  baseSlug: string,
  sourceId: string,
  externalId: string
): Promise<string> {
  const cleanBase = baseSlug.slice(0, 75) || "dsa-problem";
  const existing = await db.problem.findUnique({
    where: { slug: cleanBase },
    select: { sourceId: true, externalId: true },
  });
  if (
    !existing ||
    (existing.sourceId === sourceId && existing.externalId === externalId)
  ) {
    return cleanBase;
  }
  const suffix = externalId.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
  return `${cleanBase}-${suffix || Date.now().toString(36)}`.slice(0, 96);
}

export async function persistCandidateBatch(params: {
  candidates: CanonicalCandidateProblem[];
  sourceIdByKey: Map<string, string>;
  seenHashes: Set<string>;
}): Promise<{
  inserted: number;
  updated: number;
  skippedDuplicates: number;
  excludedByLicense: number;
  excludedByQuality: number;
}> {
  let inserted = 0;
  let updated = 0;
  let skippedDuplicates = 0;
  let excludedByLicense = 0;
  let excludedByQuality = 0;

  for (const candidate of params.candidates) {
    const quality = validateQualifiedRunnableProblem(candidate);
    if (!quality.licenseVerified) {
      excludedByLicense += 1;
      continue;
    }
    if (!quality.qualified) {
      excludedByQuality += 1;
      continue;
    }

    const sourceId = params.sourceIdByKey.get(candidate.sourceKey);
    if (!sourceId) {
      excludedByLicense += 1;
      continue;
    }

    const contentHash = computeProblemContentHash(
      candidate.title,
      candidate.description
    );

    const existingSameExternal = await db.problem.findUnique({
      where: {
        sourceId_externalId: {
          sourceId,
          externalId: candidate.externalId,
        },
      },
      select: { id: true },
    });

    if (!existingSameExternal) {
      if (params.seenHashes.has(contentHash)) {
        skippedDuplicates += 1;
        continue;
      }
      const dbHashMatch = await db.problem.findFirst({
        where: { contentHash },
        select: { id: true },
      });
      if (dbHashMatch) {
        params.seenHashes.add(contentHash);
        skippedDuplicates += 1;
        continue;
      }
    }

    params.seenHashes.add(contentHash);
    const slug = await resolveUniqueSlug(
      candidate.slug,
      sourceId,
      candidate.externalId
    );
    const canonicalTopics = normalizeRawTopicTags(
      candidate.rawTags,
      `${candidate.title} ${candidate.description.slice(0, 600)}`
    );

    const dataPayload = {
      sourceId,
      externalId: candidate.externalId,
      slug,
      title: candidate.title,
      description: candidate.description,
      difficulty: candidate.difficulty,
      constraintsText: candidate.constraintsText,
      inputFormat: candidate.inputFormat,
      outputFormat: candidate.outputFormat,
      examples: candidate.examples as unknown as Prisma.InputJsonValue,
      sampleTestCases: candidate.sampleTestCases as unknown as Prisma.InputJsonValue,
      hiddenTestCases: candidate.hiddenTestCases as unknown as Prisma.InputJsonValue,
      harnessType: candidate.harnessType,
      starterCode: candidate.starterCode as unknown as Prisma.InputJsonValue,
      supportedLanguages: candidate.supportedLanguages,
      sourcePlatform: candidate.sourcePlatform,
      originalUrl: candidate.originalUrl,
      externalRating: candidate.externalRating,
      acceptanceRate: candidate.acceptanceRate,
      solvedCountExternal: candidate.solvedCountExternal,
      timeComplexity: candidate.timeComplexity,
      spaceComplexity: candidate.spaceComplexity,
      estimatedMinutes: candidate.estimatedMinutes,
      isRunnable: true,
      metadataOnly: false,
      licenseVerified: true,
      contentHash,
    };

    if (existingSameExternal) {
      await db.problem.update({
        where: { id: existingSameExternal.id },
        data: {
          ...dataPayload,
          topics: {
            deleteMany: {},
            create: canonicalTopics.map((t) => ({
              topicSlug: t.slug,
              topicName: t.name,
            })),
          },
        },
      });
      updated += 1;
    } else {
      await db.problem.create({
        data: {
          ...dataPayload,
          topics: {
            create: canonicalTopics.map((t) => ({
              topicSlug: t.slug,
              topicName: t.name,
            })),
          },
        },
      });
      inserted += 1;
    }
  }

  return {
    inserted,
    updated,
    skippedDuplicates,
    excludedByLicense,
    excludedByQuality,
  };
}

async function seedMetadataOnlyRecords(
  sourceIdByKey: Map<string, string>,
  atcoderEntries: Awaited<ReturnType<typeof fetchAtCoderMetadataCatalog>>
): Promise<number> {
  const srcId = sourceIdByKey.get("atcoder_kenkoooo_metadata");
  const srcDef = getAuditedSource("atcoder_kenkoooo_metadata");
  if (!srcId || !srcDef || !srcDef.redistributionAllowed) return 0;

  let count = 0;
  for (const item of atcoderEntries.slice(0, 40)) {
    const contentHash = computeProblemContentHash(
      item.title,
      `metadata-only:${item.url}`
    );
    await db.problem.upsert({
      where: {
        sourceId_externalId: { sourceId: srcId, externalId: item.id },
      },
      update: {
        title: item.title,
        difficulty: item.calibratedDifficulty,
        externalRating: item.difficultyRating,
        originalUrl: item.url,
        isRunnable: false,
        metadataOnly: true,
        licenseVerified: true,
        harnessType: "none",
      },
      create: {
        sourceId: srcId,
        externalId: item.id,
        slug: `meta-atcoder-${item.id.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.slice(
          0,
          90
        ),
        title: item.title,
        description:
          "Metadata-only external index entry from kenkoooo/AtCoderProblems (MIT). Open the original URL to view the problem statement.",
        difficulty: item.calibratedDifficulty,
        constraintsText: null,
        inputFormat: null,
        outputFormat: null,
        examples: [],
        sampleTestCases: [],
        hiddenTestCases: [],
        harnessType: "none",
        starterCode: {},
        supportedLanguages: [],
        sourcePlatform: "AtCoder Metadata (kenkoooo MIT)",
        originalUrl: item.url,
        externalRating: item.difficultyRating,
        acceptanceRate: null,
        solvedCountExternal: null,
        isRunnable: false,
        metadataOnly: true,
        licenseVerified: true,
        contentHash,
      },
    });
    count += 1;
  }
  return count;
}

export async function getRunnableBankStats(): Promise<{
  Easy: number;
  Medium: number;
  totalRunnable: number;
  metadataOnlyCount: number;
  bySource: Array<{ sourceKey: string; count: number }>;
}> {
  const [easyCount, mediumCount, metadataOnlyCount, groupedSources] =
    await Promise.all([
      db.problem.count({
        where: {
          difficulty: "Easy",
          isRunnable: true,
          metadataOnly: false,
          licenseVerified: true,
        },
      }),
      db.problem.count({
        where: {
          difficulty: "Medium",
          isRunnable: true,
          metadataOnly: false,
          licenseVerified: true,
        },
      }),
      db.problem.count({
        where: {
          metadataOnly: true,
        },
      }),
      db.problem.groupBy({
        by: ["sourcePlatform"],
        where: {
          isRunnable: true,
          metadataOnly: false,
          licenseVerified: true,
        },
        _count: { id: true },
      }),
    ]);

  return {
    Easy: easyCount,
    Medium: mediumCount,
    totalRunnable: easyCount + mediumCount,
    metadataOnlyCount,
    bySource: groupedSources.map((g) => ({
      sourceKey: g.sourcePlatform,
      count: g._count.id,
    })),
  };
}

/**
 * Runs a resumable, deduplicating multi-source ingestion pass targeting >= 600 Easy
 * and >= 400 Medium license-verified runnable problems.
 */
export async function runResumableDsaIngestion(options?: {
  targetEasy?: number;
  targetMedium?: number;
  resumeJobId?: string;
  maxTacoBatches?: number;
}): Promise<IngestionRunSummary> {
  const targetEasy = options?.targetEasy ?? 650;
  const targetMedium = options?.targetMedium ?? 450;
  const maxTacoBatches = options?.maxTacoBatches ?? 80;

  const sourceIdByKey = await ensureProblemSourcesSeeded();
  const seenHashes = new Set<string>(
    (
      await db.problem.findMany({
        select: { contentHash: true },
      })
    ).map((r) => r.contentHash)
  );

  let syncJob = options?.resumeJobId
    ? await db.problemSyncJob.findUnique({ where: { id: options.resumeJobId } })
    : null;

  if (!syncJob) {
    const latestIncomplete = await db.problemSyncJob.findFirst({
      where: { sourceKey: "phase11-dsa-bank", status: { in: ["pending", "running", "failed"] } },
      orderBy: { createdAt: "desc" },
    });
    syncJob =
      latestIncomplete ??
      (await db.problemSyncJob.create({
        data: {
          sourceKey: "phase11-dsa-bank",
          status: "running",
          cursorOffset: 0,
          startedAt: new Date(),
        },
      }));
  } else {
    syncJob = await db.problemSyncJob.update({
      where: { id: syncJob.id },
      data: { status: "running", lastError: null },
    });
  }

  let fetchedCount = syncJob.fetchedCount;
  let insertedCount = syncJob.insertedCount;
  let updatedCount = syncJob.updatedCount;
  let skippedDuplicates = syncJob.skippedDuplicates;
  let errorCount = syncJob.errorCount;
  let excludedByLicense = 0;
  let excludedByQuality = 0;
  let cursorOffset = syncJob.cursorOffset;

  try {
    // 1. Metadata enrichment maps (Official Codeforces API + MIT Kenkoooo metadata)
    const [cfLookup, atcoderMeta] = await Promise.all([
      fetchCodeforcesEnrichmentMap().catch(
        () => new Map<string, CodeforcesEnrichmentEntry>()
      ),
      fetchAtCoderMetadataCatalog(40).catch(() => []),
    ]);

    if (atcoderMeta.length > 0) {
      await seedMetadataOnlyRecords(sourceIdByKey, atcoderMeta);
    }

    // 2. First-party MIT (Exercism) & CC-BY-4.0 (MBPP) sources on fresh offset === 0
    if (cursorOffset === 0) {
      const [exercismItems, mbppItems] = await Promise.all([
        fetchExercismCandidateProblems(50).catch(() => []),
        fetchMbppCandidateProblems(974).catch(() => []),
      ]);

      fetchedCount += exercismItems.length + mbppItems.length;
      const firstPartyRes = await persistCandidateBatch({
        candidates: [...exercismItems, ...mbppItems],
        sourceIdByKey,
        seenHashes,
      });
      insertedCount += firstPartyRes.inserted;
      updatedCount += firstPartyRes.updated;
      skippedDuplicates += firstPartyRes.skippedDuplicates;
      excludedByLicense += firstPartyRes.excludedByLicense;
      excludedByQuality += firstPartyRes.excludedByQuality;
    }

    // 3. Paginate TACO-verified MIT (Codeforces & Aizu only) until Easy >= targetEasy & Medium >= targetMedium
    let batchesRun = 0;
    while (batchesRun < maxTacoBatches) {
      const stats = await getRunnableBankStats();
      if (stats.Easy >= targetEasy && stats.Medium >= targetMedium) {
        break;
      }

      const batch = await fetchTacoVerifiedBatch({
        offset: cursorOffset,
        length: 50,
        cfLookup,
      });
      batchesRun += 1;
      fetchedCount += batch.rowsScanned;
      excludedByLicense += batch.excludedByLicense;

      if (batch.candidates.length > 0) {
        const persisted = await persistCandidateBatch({
          candidates: batch.candidates,
          sourceIdByKey,
          seenHashes,
        });
        insertedCount += persisted.inserted;
        updatedCount += persisted.updated;
        skippedDuplicates += persisted.skippedDuplicates;
        excludedByLicense += persisted.excludedByLicense;
        excludedByQuality += persisted.excludedByQuality;
      }

      cursorOffset = batch.nextOffset;
      await db.problemSyncJob.update({
        where: { id: syncJob.id },
        data: {
          cursorOffset,
          fetchedCount,
          insertedCount,
          updatedCount,
          skippedDuplicates,
          errorCount,
        },
      });

      if (!batch.hasMore) break;
    }

    // Assign Daily Challenge deterministically if none assigned for today UTC
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const existingDaily = await db.problem.findFirst({
      where: {
        dailyFeaturedDate: { gte: todayStart },
        isRunnable: true,
        metadataOnly: false,
      },
      select: { id: true },
    });
    if (!existingDaily) {
      const candidateDaily = await db.problem.findFirst({
        where: {
          isRunnable: true,
          metadataOnly: false,
          licenseVerified: true,
          difficulty: "Medium",
        },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      });
      if (candidateDaily) {
        await db.problem.update({
          where: { id: candidateDaily.id },
          data: { dailyFeaturedDate: todayStart },
        });
      }
    }

    const finalStats = await getRunnableBankStats();
    await db.problemSyncJob.update({
      where: { id: syncJob.id },
      data: {
        status: "completed",
        cursorOffset,
        fetchedCount,
        insertedCount,
        updatedCount,
        skippedDuplicates,
        errorCount,
        finishedAt: new Date(),
      },
    });

    return {
      syncJobId: syncJob.id,
      status: "completed",
      fetchedCount,
      insertedCount,
      updatedCount,
      skippedDuplicates,
      excludedByLicense,
      excludedByQuality,
      metadataOnlyCount: finalStats.metadataOnlyCount,
      totalsByDifficulty: {
        Easy: finalStats.Easy,
        Medium: finalStats.Medium,
        totalRunnable: finalStats.totalRunnable,
      },
      totalsBySource: finalStats.bySource,
    };
  } catch (err) {
    errorCount += 1;
    const msg = err instanceof Error ? err.message : "Unknown ingestion error";
    await db.problemSyncJob.update({
      where: { id: syncJob.id },
      data: {
        status: "failed",
        cursorOffset,
        fetchedCount,
        insertedCount,
        updatedCount,
        skippedDuplicates,
        errorCount,
        lastError: msg.slice(0, 1000),
      },
    });

    const stats = await getRunnableBankStats();
    return {
      syncJobId: syncJob.id,
      status: "failed",
      fetchedCount,
      insertedCount,
      updatedCount,
      skippedDuplicates,
      excludedByLicense,
      excludedByQuality,
      metadataOnlyCount: stats.metadataOnlyCount,
      totalsByDifficulty: {
        Easy: stats.Easy,
        Medium: stats.Medium,
        totalRunnable: stats.totalRunnable,
      },
      totalsBySource: stats.bySource,
      error: msg,
    };
  }
}

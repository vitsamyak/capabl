import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrRefreshRecommendations } from "@/lib/dsa/recommendations";
import { sanitizeSampleTestCases } from "@/lib/dsa/problems";
import { problemListQuerySchema } from "@/lib/validation";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const url = new URL(req.url);
  const parsed = problemListQuerySchema.safeParse({
    page: url.searchParams.get("page") ?? undefined,
    pageSize: url.searchParams.get("pageSize") ?? undefined,
    tab: url.searchParams.get("tab") ?? undefined,
    search: url.searchParams.get("search") ?? undefined,
    difficulty: url.searchParams.get("difficulty") ?? undefined,
    topic: url.searchParams.get("topic") ?? undefined,
    source: url.searchParams.get("source") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    sort: url.searchParams.get("sort") ?? undefined,
    includeMetadataOnly: url.searchParams.get("includeMetadataOnly") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid problem catalog query parameters",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const query = parsed.data;

  // Recommended tab delegates directly to Wave 3 recommendation engine
  if (query.tab === "recommended") {
    const recs = await getOrRefreshRecommendations(userId, {
      limit: Math.min(20, query.pageSize),
      useGemini: false,
    });
    const filteredRecs = recs.filter((rec) => {
      if (query.difficulty !== "all" && rec.difficulty !== query.difficulty) {
        return false;
      }
      if (
        query.topic !== "all" &&
        !rec.topics.some((t) => t.topicSlug === query.topic)
      ) {
        return false;
      }
      if (query.search) {
        const needle = query.search.toLowerCase();
        const matchTitle = rec.title.toLowerCase().includes(needle);
        const matchTopic = rec.topics.some((t) =>
          t.topicName.toLowerCase().includes(needle)
        );
        if (!matchTitle && !matchTopic) return false;
      }
      return true;
    });

    return NextResponse.json({
      tab: "recommended",
      page: 1,
      pageSize: query.pageSize,
      total: filteredRecs.length,
      totalPages: 1,
      recommendations: filteredRecs,
      problems: filteredRecs.map((r) => ({
        id: r.problemId,
        slug: r.slug,
        title: r.title,
        difficulty: r.difficulty,
        topics: r.topics,
        sourcePlatform: r.sourcePlatform,
        originalUrl: r.originalUrl,
        estimatedMinutes: r.estimatedMinutes,
        acceptanceRate: r.acceptanceRate,
        supportedLanguages: r.supportedLanguages,
        isRunnable: true,
        metadataOnly: false,
        userStatus: "unsolved",
        recommendation: {
          rank: r.rank,
          whyRecommended: r.whyRecommended,
          targetSkill: r.targetSkill,
          currentProficiency: r.currentProficiency,
          expectedDifficulty: r.expectedDifficulty,
          learningObjective: r.learningObjective,
          evidenceSignals: r.evidenceSignals,
        },
      })),
    });
  }

  // Base filter strictly enforces runnable + licensed problems unless metadata-only requested
  const baseWhere: Prisma.ProblemWhereInput =
    query.includeMetadataOnly === "true"
      ? { licenseVerified: true }
      : { isRunnable: true, metadataOnly: false, licenseVerified: true };

  const andClauses: Prisma.ProblemWhereInput[] = [baseWhere];

  if (query.difficulty !== "all") {
    andClauses.push({ difficulty: query.difficulty });
  }
  if (query.topic !== "all") {
    andClauses.push({
      topics: { some: { topicSlug: query.topic.toLowerCase() } },
    });
  }
  if (query.source !== "all") {
    andClauses.push({
      source: { key: query.source },
    });
  }
  if (query.search) {
    andClauses.push({
      OR: [
        { title: { contains: query.search, mode: "insensitive" } },
        { description: { contains: query.search, mode: "insensitive" } },
        {
          topics: {
            some: { topicName: { contains: query.search, mode: "insensitive" } },
          },
        },
      ],
    });
  }
  if (query.tab === "daily") {
    andClauses.push({ dailyFeaturedDate: { not: null } });
  }

  // User progress filtering scoped strictly to session.user.id
  if (query.status === "solved") {
    andClauses.push({
      progressRecords: { some: { userId, status: "solved" } },
    });
  } else if (query.status === "attempted") {
    andClauses.push({
      progressRecords: { some: { userId, status: "attempted" } },
    });
  } else if (query.status === "unsolved") {
    andClauses.push({
      progressRecords: { none: { userId, status: "solved" } },
    });
  }

  const finalWhere: Prisma.ProblemWhereInput = { AND: andClauses };

  // Random problem shortcut returns 1 matching runnable problem
  if (query.tab === "random") {
    const matchCount = await db.problem.count({ where: finalWhere });
    const skip = matchCount > 0 ? Math.floor(Math.random() * matchCount) : 0;
    const randomItems = await db.problem.findMany({
      where: finalWhere,
      skip,
      take: 1,
      select: {
        id: true,
        slug: true,
        title: true,
        difficulty: true,
        sourcePlatform: true,
        originalUrl: true,
        estimatedMinutes: true,
        acceptanceRate: true,
        solvedCountExternal: true,
        supportedLanguages: true,
        isRunnable: true,
        metadataOnly: true,
        licenseVerified: true,
        sampleTestCases: true,
        createdAt: true,
        topics: { select: { topicSlug: true, topicName: true } },
        source: { select: { key: true, name: true, licenseName: true } },
        progressRecords: {
          where: { userId },
          select: { status: true, attemptsCount: true, bestPassRate: true },
        },
      },
    });

    return NextResponse.json({
      tab: "random",
      page: 1,
      pageSize: 1,
      total: matchCount,
      totalPages: matchCount > 0 ? 1 : 0,
      problems: randomItems.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        difficulty: p.difficulty,
        topics: p.topics,
        sourcePlatform: p.sourcePlatform,
        source: p.source,
        originalUrl: p.originalUrl,
        estimatedMinutes: p.estimatedMinutes,
        acceptanceRate: p.acceptanceRate,
        solvedCountExternal: p.solvedCountExternal,
        supportedLanguages: p.supportedLanguages,
        isRunnable: p.isRunnable,
        metadataOnly: p.metadataOnly,
        sampleCaseCount: sanitizeSampleTestCases(p.sampleTestCases).length,
        userStatus: p.progressRecords[0]?.status ?? "unsolved",
        attemptsCount: p.progressRecords[0]?.attemptsCount ?? 0,
        bestPassRate: p.progressRecords[0]?.bestPassRate ?? 0,
        createdAt: p.createdAt.toISOString(),
      })),
    });
  }

  let orderBy: Prisma.ProblemOrderByWithRelationInput[];
  if (query.tab === "recent" || query.sort === "recent") {
    orderBy = [{ createdAt: "desc" }, { id: "asc" }];
  } else if (query.tab === "daily") {
    orderBy = [{ dailyFeaturedDate: "desc" }, { id: "asc" }];
  } else if (query.sort === "title") {
    orderBy = [{ title: "asc" }, { id: "asc" }];
  } else if (query.sort === "difficulty") {
    orderBy = [{ difficulty: "asc" }, { title: "asc" }, { id: "asc" }];
  } else if (query.sort === "acceptance") {
    orderBy = [{ acceptanceRate: "desc" }, { solvedCountExternal: "desc" }, { id: "asc" }];
  } else {
    orderBy = [{ difficulty: "asc" }, { solvedCountExternal: "desc" }, { id: "asc" }];
  }

  const skip = (query.page - 1) * query.pageSize;
  const [total, items] = await Promise.all([
    db.problem.count({ where: finalWhere }),
    db.problem.findMany({
      where: finalWhere,
      orderBy,
      skip,
      take: query.pageSize,
      // Explicitly omit hiddenTestCases so hidden test vectors are never serialized
      select: {
        id: true,
        slug: true,
        title: true,
        difficulty: true,
        sourcePlatform: true,
        originalUrl: true,
        estimatedMinutes: true,
        acceptanceRate: true,
        solvedCountExternal: true,
        supportedLanguages: true,
        isRunnable: true,
        metadataOnly: true,
        licenseVerified: true,
        sampleTestCases: true,
        dailyFeaturedDate: true,
        createdAt: true,
        topics: { select: { topicSlug: true, topicName: true } },
        source: { select: { key: true, name: true, licenseName: true } },
        progressRecords: {
          where: { userId },
          select: { status: true, attemptsCount: true, bestPassRate: true },
        },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));

  return NextResponse.json({
    tab: query.tab,
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages,
    problems: items.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      difficulty: p.difficulty,
      topics: p.topics,
      sourcePlatform: p.sourcePlatform,
      source: p.source,
      originalUrl: p.originalUrl,
      estimatedMinutes: p.estimatedMinutes,
      acceptanceRate: p.acceptanceRate,
      solvedCountExternal: p.solvedCountExternal,
      supportedLanguages: p.supportedLanguages,
      isRunnable: p.isRunnable,
      metadataOnly: p.metadataOnly,
      sampleCaseCount: sanitizeSampleTestCases(p.sampleTestCases).length,
      userStatus: p.progressRecords[0]?.status ?? "unsolved",
      attemptsCount: p.progressRecords[0]?.attemptsCount ?? 0,
      bestPassRate: p.progressRecords[0]?.bestPassRate ?? 0,
      dailyFeaturedDate: p.dailyFeaturedDate?.toISOString() ?? null,
      createdAt: p.createdAt.toISOString(),
    })),
  });
}

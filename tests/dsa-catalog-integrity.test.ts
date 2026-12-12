import "dotenv/config";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { CANONICAL_DSA_TOPICS } from "@/lib/dsa/topics";

describe("Phase 11 Wave 6: Live PostgreSQL Question Bank & Licensing Integrity Audit", () => {
  it("meets >= 1,000 runnable problems (>= 600 Easy, >= 400 Medium) with strict metadata-only and license separation", async () => {
    const [
      totalRunnable,
      easyRunnable,
      mediumRunnable,
      metadataOnlyCount,
      metadataMarkedRunnable,
      unverifiedLicenseRunnable,
      leetcodeMatches,
    ] = await Promise.all([
      db.problem.count({
        where: { isRunnable: true, metadataOnly: false, licenseVerified: true },
      }),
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
      db.problem.count({ where: { metadataOnly: true } }),
      db.problem.count({ where: { metadataOnly: true, isRunnable: true } }),
      db.problem.count({ where: { isRunnable: true, licenseVerified: false } }),
      db.problem.count({
        where: {
          OR: [
            { sourcePlatform: { contains: "leetcode", mode: "insensitive" } },
            { originalUrl: { contains: "leetcode", mode: "insensitive" } },
            { slug: { contains: "leetcode", mode: "insensitive" } },
          ],
        },
      }),
    ]);

    expect(totalRunnable).toBeGreaterThanOrEqual(1000);
    expect(easyRunnable).toBeGreaterThanOrEqual(600);
    expect(mediumRunnable).toBeGreaterThanOrEqual(400);
    expect(metadataOnlyCount).toBeGreaterThan(0);
    expect(metadataMarkedRunnable).toBe(0);
    expect(unverifiedLicenseRunnable).toBe(0);
    expect(leetcodeMatches).toBe(0);
  });

  it("verifies every runnable problem has complete statements, non-empty test cases, supported harnesses, attribution, and unique external IDs", async () => {
    const runnableProblems = await db.problem.findMany({
      where: { isRunnable: true, metadataOnly: false, licenseVerified: true },
      select: {
        id: true,
        slug: true,
        sourcePlatform: true,
        externalId: true,
        originalUrl: true,
        description: true,
        sampleTestCases: true,
        hiddenTestCases: true,
        supportedLanguages: true,
        harnessType: true,
        source: {
          select: {
            key: true,
            licenseName: true,
            redistributionAllowed: true,
            isMetadataOnly: true,
            attributionText: true,
          },
        },
      },
    });

    expect(runnableProblems.length).toBeGreaterThanOrEqual(1000);

    const seenExternalKeys = new Set<string>();
    const validHarnesses = new Set(["function", "stdio", "expression"]);

    for (const p of runnableProblems) {
      expect(p.description.trim().length, `${p.slug} description too short`).toBeGreaterThanOrEqual(20);
      const sampleCount = Array.isArray(p.sampleTestCases) ? p.sampleTestCases.length : 0;
      const hiddenCount = Array.isArray(p.hiddenTestCases) ? p.hiddenTestCases.length : 0;
      expect(sampleCount + hiddenCount, `${p.slug} has zero test cases`).toBeGreaterThan(0);
      expect(p.supportedLanguages.length, `${p.slug} missing supportedLanguages`).toBeGreaterThan(0);
      expect(validHarnesses.has(p.harnessType), `${p.slug} invalid harness ${p.harnessType}`).toBe(true);
      expect(p.originalUrl.startsWith("http"), `${p.slug} invalid originalUrl`).toBe(true);
      expect(p.source?.redistributionAllowed, `${p.slug} source missing redistributionAllowed`).toBe(true);
      expect(p.source?.isMetadataOnly, `${p.slug} source marked metadataOnly`).toBe(false);
      expect(Boolean(p.source?.attributionText?.trim()), `${p.slug} missing attributionText`).toBe(true);

      const key = `${p.sourcePlatform}:${p.externalId}`;
      expect(seenExternalKeys.has(key), `Duplicate external key ${key}`).toBe(false);
      seenExternalKeys.add(key);
    }
  });

  it("validates canonical 25-topic taxonomy consistency across all stored ProblemTopic mappings", async () => {
    expect(CANONICAL_DSA_TOPICS).toHaveLength(25);
    const validSlugs = new Set<string>(CANONICAL_DSA_TOPICS.map((t) => t.slug));

    const topicGroups = await db.problemTopic.groupBy({
      by: ["topicSlug"],
      _count: { problemId: true },
    });

    expect(topicGroups.length).toBeGreaterThanOrEqual(20);
    for (const group of topicGroups) {
      expect(validSlugs.has(group.topicSlug), `Non-canonical topicSlug ${group.topicSlug}`).toBe(true);
      expect(group._count.problemId).toBeGreaterThan(0);
    }
  });
});

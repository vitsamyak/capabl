import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MAX_RESUME_BYTES } from "@/lib/parsers/resume";

function collectRouteFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectRouteFiles(full));
    } else if (entry.name === "route.ts") {
      results.push(full);
    }
  }
  return results;
}

describe("Production Vercel deployment readiness invariants", () => {
  it("runs prisma generate in both postinstall and prebuild scripts", () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8")
    ) as { scripts: Record<string, string> };

    expect(pkg.scripts.postinstall).toContain("prisma generate");
    expect(pkg.scripts.prebuild).toContain("prisma generate");
    expect(pkg.scripts.postinstall).toContain("sync:monaco");
    expect(pkg.scripts.prebuild).toContain("sync:monaco");
  });

  it("configures Neon pooled DATABASE_URL and directUrl DIRECT_URL in prisma/schema.prisma", () => {
    const schema = fs.readFileSync(
      path.join(process.cwd(), "prisma", "schema.prisma"),
      "utf8"
    );
    expect(schema).toContain('url       = env("DATABASE_URL")');
    expect(schema).toContain('directUrl = env("DIRECT_URL")');
  });

  it("uses Next.js after() for serverless-safe background job scheduling", () => {
    const runnerSrc = fs.readFileSync(
      path.join(process.cwd(), "src", "lib", "jobs", "runner.ts"),
      "utf8"
    );
    expect(runnerSrc).toContain('import { after } from "next/server"');
    expect(runnerSrc).toContain("after(executeTask)");
  });

  it("enforces maxDuration within Vercel Hobby limits on async, AI, and sandbox routes", () => {
    const routesRequiringDuration = [
      "src/app/api/integrations/github/route.ts",
      "src/app/api/twin/synthesize/route.ts",
      "src/app/api/roadmap/route.ts",
      "src/app/api/assessments/workplace/route.ts",
      "src/app/api/assessments/workplace/generate/route.ts",
      "src/app/api/interview/start/route.ts",
      "src/app/api/interview/turn/route.ts",
      "src/app/api/interview/complete/route.ts",
      "src/app/api/evidence/resume/route.ts",
      "src/app/api/arena/submit/route.ts",
      "src/app/api/problems/submit/route.ts",
      "src/app/api/problems/sync/route.ts",
    ];

    for (const relPath of routesRequiringDuration) {
      const content = fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
      const match = content.match(/export const maxDuration = (\d+);/);
      expect(match, `${relPath} missing maxDuration`).not.toBeNull();
      const seconds = Number(match?.[1]);
      expect(seconds).toBeGreaterThanOrEqual(60);
      expect(seconds).toBeLessThanOrEqual(300);
    }
  });

  it("marks Upstash & rate-limit security modules strictly server-only", () => {
    const upstashSrc = fs.readFileSync(
      path.join(process.cwd(), "src", "lib", "security", "upstash.ts"),
      "utf8"
    );
    const rateLimitSrc = fs.readFileSync(
      path.join(process.cwd(), "src", "lib", "security", "rate-limit.ts"),
      "utf8"
    );
    expect(upstashSrc.startsWith('import "server-only";')).toBe(true);
    expect(rateLimitSrc.startsWith('import "server-only";')).toBe(true);
  });

  it("caps resume uploads at 4MB to stay under Vercel's 4.5MB Serverless request body limit", () => {
    expect(MAX_RESUME_BYTES).toBe(4 * 1024 * 1024);
    expect(MAX_RESUME_BYTES).toBeLessThan(4.5 * 1024 * 1024);
  });

  it("enforces validateRequestOrigin across all mutating API routes except Auth.js internals", () => {
    const apiRoot = path.join(process.cwd(), "src", "app", "api");
    const routeFiles = collectRouteFiles(apiRoot);
    const missingOriginGuards: string[] = [];

    for (const fullPath of routeFiles) {
      const rel = path.relative(process.cwd(), fullPath).replace(/\\/g, "/");
      if (rel === "src/app/api/auth/[...nextauth]/route.ts") continue;

      const content = fs.readFileSync(fullPath, "utf8");
      const hasMutation = /export async function (POST|PATCH|PUT|DELETE)\b/.test(
        content
      );
      if (hasMutation && !content.includes("validateRequestOrigin")) {
        missingOriginGuards.push(rel);
      }
    }

    expect(missingOriginGuards).toEqual([]);
  });
});

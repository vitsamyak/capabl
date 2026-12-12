import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { WORKPLACE_TASK_TYPES } from "@/lib/assessments/workplace-types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => React.createElement("a", { href, ...rest }, children),
}));

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return {
    ...actual,
    motion: new Proxy(
      {},
      {
        get:
          (_target, tag: string) =>
          ({
            children,
            ...props
          }: {
            children?: React.ReactNode;
            [key: string]: unknown;
          }) =>
            React.createElement(
              typeof tag === "string" ? tag : "div",
              props,
              children
            ),
      }
    ),
  };
});

import { AssessmentsHub } from "@/components/assessments/AssessmentsHub";

const SRC_DIR = path.join(process.cwd(), "src");

function collectTsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      results.push(...collectTsFiles(full));
    } else if (entry.endsWith(".ts") || entry.endsWith(".tsx")) {
      results.push(full);
    }
  }
  return results;
}

function extractRuntimeImports(sourceText: string): string[] {
  const specs: string[] = [];
  // Remove comments so comment examples don't trigger false matches
  const stripped = sourceText
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");

  // Match side-effect imports: import "..."
  for (const m of stripped.matchAll(/^\s*import\s+["']([^"']+)["']\s*;?/gm)) {
    specs.push(m[1]);
  }

  // Match value imports & re-exports across lines (excluding pure `import type` / `export type`)
  const stmtRegex =
    /(?:^|\n)\s*(import|export)\s+(?!type\b)[\s\S]*?\bfrom\s+["']([^"']+)["']/g;
  for (const m of stripped.matchAll(stmtRegex)) {
    specs.push(m[2]);
  }
  return specs;
}

function resolveImportTarget(fromFile: string, spec: string): string | null {
  if (spec === "@prisma/client" || spec === "server-only") {
    return spec;
  }
  let base: string | null = null;
  if (spec.startsWith("@/")) {
    base = path.join(SRC_DIR, spec.slice(2));
  } else if (spec.startsWith("./") || spec.startsWith("../")) {
    base = path.resolve(path.dirname(fromFile), spec);
  }
  if (!base) return null;

  for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    const candidate = path.normalize(base + ext);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

describe("Server / Client Module Boundary & Skill Assessments Regression", () => {
  it("prevents any Client Component from transitively importing db.ts, @prisma/client, or server-only modules", () => {
    const allFiles = collectTsFiles(SRC_DIR);
    const clientFiles = allFiles.filter((f) =>
      /^\s*["']use client["']/.test(fs.readFileSync(f, "utf8"))
    );
    expect(clientFiles.length).toBeGreaterThan(10);

    const dbPath = path.normalize(path.join(SRC_DIR, "lib", "db.ts"));
    const runtimeByFile = new Map<string, string[]>();
    const serverOnlyFiles = new Set<string>();

    for (const file of allFiles) {
      const content = fs.readFileSync(file, "utf8");
      const specs = extractRuntimeImports(content);
      if (specs.includes("server-only")) {
        serverOnlyFiles.add(path.normalize(file));
      }
      runtimeByFile.set(path.normalize(file), specs);
    }

    const leaks: string[] = [];

    for (const clientFile of clientFiles) {
      const normClient = path.normalize(clientFile);
      const visited = new Set<string>();
      const queue: Array<{ file: string; chain: string[] }> = [
        { file: normClient, chain: [path.relative(process.cwd(), normClient)] },
      ];

      while (queue.length > 0) {
        const current = queue.shift()!;
        if (visited.has(current.file)) continue;
        visited.add(current.file);

        const specs = runtimeByFile.get(current.file) ?? [];
        for (const spec of specs) {
          const target = resolveImportTarget(current.file, spec);
          if (!target) continue;

          if (
            target === "@prisma/client" ||
            target === "server-only" ||
            target === dbPath ||
            serverOnlyFiles.has(target)
          ) {
            const label =
              target === "@prisma/client" || target === "server-only"
                ? target
                : path.relative(process.cwd(), target);
            leaks.push(`${current.chain.join(" -> ")} -> ${label}`);
          } else if (!visited.has(target)) {
            queue.push({
              file: target,
              chain: [...current.chain, path.relative(process.cwd(), target)],
            });
          }
        }
      }
    }

    expect(leaks).toEqual([]);
  });

  it("enforces server-only guards on database, auth, AI, and DSA backend modules", () => {
    const guardedModules = [
      "src/lib/db.ts",
      "src/lib/auth.ts",
      "src/lib/ai/client.ts",
      "src/lib/ai/workplace-generator.ts",
      "src/lib/twin/engine.ts",
      "src/lib/analytics/engine.ts",
      "src/lib/dsa/progress.ts",
      "src/lib/dsa/recommendations.ts",
      "src/lib/dsa/problems.ts",
      "src/lib/dsa/licensing.ts",
      "src/lib/dsa/ingest.ts",
      "src/lib/assessments/catalog.ts",
    ];

    for (const rel of guardedModules) {
      const text = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
      expect(text, `${rel} must import "server-only"`).toMatch(
        /^\s*import\s+["']server-only["'];?/m
      );
    }
  });

  it("renders AssessmentsHub purely in client context with serialized challenges & task types without touching Prisma", () => {
    const html = renderToStaticMarkup(
      React.createElement(AssessmentsHub, {
        challenges: [
          {
            id: "ch-work-1",
            slug: "api-latency-incident",
            ownerUserId: null,
            title: "Diagnose API Cache Stampede",
            kind: "workplace",
            difficulty: "Medium",
            prompt: "Resolve p99 cache stampede on hot profile endpoints.",
            constraints: {
              domain: "Backend",
              skillName: "Caching & Distributed Systems",
              stakeholder: "VP Engineering",
              contextBullets: ["Redis hit rate dropped to 22%"],
              rubricCriteria: [
                {
                  name: "Mitigation Plan",
                  weight: 50,
                  guidance: "Use single-flight lock or stale-while-revalidate.",
                },
              ],
              estimatedMinutes: 25,
            },
          },
          {
            id: "ch-code-1",
            slug: "valid-config-brackets",
            ownerUserId: null,
            title: "Balanced Config Delimiters",
            kind: "coding",
            difficulty: "Easy",
            prompt: "Validate nested brackets cleanly.",
            constraints: { domain: "Frontend", estimatedMinutes: 15 },
          },
        ],
        initialSubmissions: [
          {
            id: "sub-w1",
            challengeId: "ch-work-1",
            language: "architecture",
            passedCount: 3,
            totalCount: 3,
            codeQualityScore: 86,
            timeComplexity: null,
            spaceComplexity: null,
            aiFeedback: "Strong single-flight mitigation.",
            rubricBreakdown: null,
            provider: "gemini",
            aiProvider: "gemini",
            aiModel: "gemini-3.5-flash",
            status: "completed",
            createdAt: "2026-12-06T10:00:00.000Z",
            challenge: {
              slug: "api-latency-incident",
              title: "Diagnose API Cache Stampede",
              kind: "workplace",
              difficulty: "Medium",
            },
          },
        ],
      })
    );

    expect(html).toContain("Skill Assessments");
    expect(html).toContain("Real-World Work Scenarios");
    expect(html).toContain("Diagnose API Cache Stampede");
    expect(html).toContain("Create Custom Scenario");
    expect(html).toContain("Balanced Config Delimiters");
    for (const taskType of WORKPLACE_TASK_TYPES) {
      expect(html).toContain(taskType.label);
    }
  });
});

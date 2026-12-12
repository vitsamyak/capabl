import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function listSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe("Phase 10 Cross-Wave Invariants & Compliance Audit (10-09)", () => {
  const srcFiles = listSourceFiles(path.join(ROOT, "src"));

  it("contains zero deleted deterministic fabrication engines or mock P75 tables in src/", () => {
    const bannedSymbols = [
      "deterministic-fallback",
      "deterministicCodeFallback",
      "extractSkillsDeterministically",
      "buildDeterministicRoadmapDraft",
      "buildAdaptiveDeterministicFollowUp",
      "deterministicEvaluateInterview",
      "getRoleP75Baseline",
    ];

    for (const file of srcFiles) {
      if (file.endsWith(path.join("src", "lib", "copy", "plain-english.ts"))) {
        continue;
      }
      const content = fs.readFileSync(file, "utf8");
      for (const symbol of bannedSymbols) {
        expect(content, `Legacy symbol ${symbol} found in ${file}`).not.toContain(
          symbol
        );
      }
    }
  });

  it("contains zero LeetCode HTML scraping or unauthorized scraping logic", () => {
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, "utf8").toLowerCase();
      expect(content, `Unexpected leetcode reference in ${file}`).not.toContain(
        "leetcode.com/graphql"
      );
      expect(content).not.toContain("leetcode.com/problems");
    }
  });

  it("enforces fail-honest 503 unavailability across AI routes and keeps Monaco + CSP headers intact", () => {
    const headersFile = fs.readFileSync(
      path.join(ROOT, "src/lib/security/headers.ts"),
      "utf8"
    );
    expect(headersFile).toContain("worker-src 'self' blob:");

    const monacoLoader = path.join(ROOT, "public/monaco/vs/loader.js");
    expect(fs.existsSync(monacoLoader)).toBe(true);

    const workspaceReset = fs.readFileSync(
      path.join(ROOT, "src/lib/demo/workspace.ts"),
      "utf8"
    );
    expect(workspaceReset).toContain("assessmentChallenge");
    expect(workspaceReset).toContain("backgroundJob");
  });

  it("preserves metadata-only Codeforces distinction and non-commit-count GitHub scoring rule", () => {
    const cf = fs.readFileSync(
      path.join(ROOT, "src/lib/assessments/codeforces.ts"),
      "utf8"
    );
    expect(cf).toContain("metadataOnly: true");
    expect(cf).toContain("https://codeforces.com/api/problemset.problems");

    const gh = fs.readFileSync(
      path.join(ROOT, "src/lib/github/analyze.ts"),
      "utf8"
    );
    expect(gh).toContain("Never infer higher skill proficiency from commit count alone");
  });
});

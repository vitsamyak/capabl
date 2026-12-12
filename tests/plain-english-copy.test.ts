import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CAPABL_COPY,
  formatFriendlyApiError,
  sanitizeUserFacingText,
} from "@/lib/copy/plain-english";

const COMPONENTS_DIR = path.join(process.cwd(), "src", "components");

function collectTsxFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...collectTsxFiles(full));
    else if (entry.endsWith(".tsx") || entry.endsWith(".ts")) out.push(full);
  }
  return out;
}

describe("Wave 1 Plain English Copy & UI Hygiene", () => {
  it("strips internal infrastructure & env var strings from user-facing errors", () => {
    expect(
      formatFriendlyApiError({
        status: 503,
        serverError: "GEMINI_API_KEY unset in runtime",
        code: "AI_UNAVAILABLE",
      })
    ).toBe(CAPABL_COPY.states.aiUnavailable);

    expect(
      sanitizeUserFacingText("SANDBOX_API_URL failed connection")
    ).toBe(CAPABL_COPY.states.aiUnavailable);

    expect(
      formatFriendlyApiError({ status: 429 })
    ).toContain("wait a few seconds");
  });

  it("contains zero banned dev jargon or leaked infra tokens across UI components", () => {
    const bannedPatterns = [
      /GEMINI_API_KEY/g,
      /SANDBOX_API_URL/g,
      /ALLOW_LOCAL_SANDBOX/g,
      /Magic-byte validated/g,
      /finalizing in Wave 3/g,
      /from database state/g,
      /Longitudinal Telemetry/g,
      /Set GITHUB_CLIENT_ID/g,
    ];

    const files = collectTsxFiles(COMPONENTS_DIR);
    expect(files.length).toBeGreaterThan(15);

    for (const file of files) {
      const content = readFileSync(file, "utf8");
      for (const pattern of bannedPatterns) {
        expect(
          content,
          `${path.relative(COMPONENTS_DIR, file)} matched banned pattern ${pattern}`
        ).not.toMatch(pattern);
      }
    }
  });
});

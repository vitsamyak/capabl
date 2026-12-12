import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const mockGenerateContent = vi.fn();

vi.mock("@google/genai", () => ({
  GoogleGenAI: class MockGoogleGenAI {
    models = {
      generateContent: (...args: unknown[]) => mockGenerateContent(...args),
    };
  },
}));

import {
  getConfiguredGeminiModel,
  runStructuredGemini,
  aiUnavailableNextResponse,
} from "@/lib/ai/client";
import { extractStructuredResume } from "@/lib/ai/resume-extractor";

describe("AI gateway client & structured resume extractor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("GEMINI_API_KEY", "test-gemini-key");
    vi.stubEnv("GEMINI_MODEL", "gemini-3.5-flash");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("returns AI_NOT_CONFIGURED 503 cleanly when GEMINI_API_KEY is unset", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const res = await runStructuredGemini({
      systemInstruction: "Return json",
      userPrompt: "Hello",
      schema: z.object({ ok: z.boolean() }),
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe("AI_NOT_CONFIGURED");
      expect(res.status).toBe(503);
      expect(res.aiStatus).toBe("unavailable");
      expect(res.provider).toBe("none");
    }
  });

  it("reads GEMINI_MODEL from environment with safe default", () => {
    expect(getConfiguredGeminiModel({ GEMINI_MODEL: "gemini-3.8-flash" })).toBe(
      "gemini-3.8-flash"
    );
    expect(getConfiguredGeminiModel({})).toBe("gemini-3.5-flash");
  });

  it("passes responseJsonSchema to Gemini and maps malformed JSON and Zod errors to AI_INVALID_RESPONSE 503", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: "not valid json {",
    });

    const malformedRes = await runStructuredGemini({
      systemInstruction: "Return json",
      userPrompt: "Test malformed",
      schema: z.object({ score: z.number() }),
    });
    expect(malformedRes.ok).toBe(false);
    if (!malformedRes.ok) {
      expect(malformedRes.code).toBe("AI_INVALID_RESPONSE");
      expect(malformedRes.status).toBe(503);
    }

    const callConfig = mockGenerateContent.mock.calls[0]?.[0]?.config;
    expect(callConfig?.responseMimeType).toBe("application/json");
    expect(callConfig?.responseJsonSchema).toMatchObject({
      type: "object",
      properties: expect.objectContaining({ score: expect.any(Object) }),
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: '{"wrongField": 123}',
    });

    const res = await runStructuredGemini({
      systemInstruction: "Return json",
      userPrompt: "Test",
      schema: z.object({ score: z.number() }),
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe("AI_INVALID_RESPONSE");
      expect(res.status).toBe(503);
      const http = aiUnavailableNextResponse(res);
      expect(http.status).toBe(503);
    }
  });

  it("maps 429 rate limits and timeouts to explicit 503 error codes", async () => {
    mockGenerateContent.mockRejectedValueOnce(
      Object.assign(new Error("RESOURCE_EXHAUSTED: quota exceeded"), { status: 429 })
    );
    const rateRes = await runStructuredGemini({
      systemInstruction: "Return json",
      userPrompt: "Test",
      schema: z.object({ ok: z.boolean() }),
    });
    expect(rateRes.ok).toBe(false);
    if (!rateRes.ok) {
      expect(rateRes.code).toBe("AI_RATE_LIMITED");
    }

    vi.useFakeTimers();
    mockGenerateContent.mockImplementationOnce(() => new Promise(() => {}));
    const pending = runStructuredGemini({
      systemInstruction: "Return json",
      userPrompt: "Slow",
      schema: z.object({ ok: z.boolean() }),
      timeoutMs: 50,
    });
    await vi.advanceTimersByTimeAsync(60);
    const timeoutRes = await pending;
    expect(timeoutRes.ok).toBe(false);
    if (!timeoutRes.ok) {
      expect(timeoutRes.code).toBe("AI_TIMEOUT");
      expect(timeoutRes.status).toBe(503);
    }
  });

  it("extractStructuredResume handles fenced JSON and returns provider/model metadata", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: `\`\`\`json
      {
        "candidateSummary": "Full-stack engineer with 4 years of production TypeScript and Postgres experience.",
        "education": [{ "institution": "MIT", "degree": "B.S. CS", "graduationYear": "2022" }],
        "experience": [{ "company": "Acme", "role": "Engineer", "period": "2022-2025", "highlights": ["Built APIs"] }],
        "projects": [{ "title": "Grid", "summary": "Distributed queue", "techStack": ["Go", "Redis"] }],
        "skillClaims": [{ "name": "TypeScript", "evidenceQuote": "Production TypeScript APIs" }]
      }
      \`\`\``,
    });

    const out = await extractStructuredResume("Sample resume text long enough for extraction");
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.provider).toBe("gemini");
      expect(out.model).toBe("gemini-3.5-flash");
      expect(out.data.education[0]?.institution).toBe("MIT");
      expect(out.data.skillClaims[0]?.name).toBe("TypeScript");
    }
  });
});

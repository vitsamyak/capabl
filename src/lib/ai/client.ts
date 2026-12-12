import "server-only";
import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CAPABL_COPY } from "@/lib/copy/plain-english";
import { logger } from "@/lib/logger";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash";

export type AiFailureCode =
  | "AI_NOT_CONFIGURED"
  | "AI_RATE_LIMITED"
  | "AI_TIMEOUT"
  | "AI_INVALID_RESPONSE"
  | "AI_UNAVAILABLE";

export type AiExecutionResult<T> =
  | {
      ok: true;
      data: T;
      aiStatus: "completed";
      provider: "gemini";
      model: string;
    }
  | {
      ok: false;
      code: AiFailureCode;
      status: 503;
      aiStatus: "unavailable";
      provider: "none";
      model: string | null;
      message: string;
    };

export function getConfiguredGeminiModel(
  env: Record<string, string | undefined> = process.env
): string {
  return env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

export function extractJsonObjectText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function buildResponseJsonSchema(
  schema: z.ZodType<unknown>
): Record<string, unknown> | undefined {
  try {
    const jsonSchema = z.toJSONSchema(schema, { unrepresentable: "any" });
    if (jsonSchema && typeof jsonSchema === "object") {
      return jsonSchema as Record<string, unknown>;
    }
  } catch {
    // Fall back to prompt-instructed JSON when a schema contains unconvertible types
  }
  return undefined;
}

export async function runStructuredGemini<T>(params: {
  systemInstruction: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  temperature?: number;
  timeoutMs?: number;
  model?: string;
}): Promise<AiExecutionResult<T>> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = params.model?.trim() || getConfiguredGeminiModel();

  if (!apiKey) {
    logger.warn("ai.not_configured", { model });
    return {
      ok: false,
      code: "AI_NOT_CONFIGURED",
      status: 503,
      aiStatus: "unavailable",
      provider: "none",
      model: null,
      message: CAPABL_COPY.states.aiUnavailable,
    };
  }

  const timeoutMs = params.timeoutMs ?? 30_000;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const responseJsonSchema = buildResponseJsonSchema(
      params.schema as z.ZodType<unknown>
    );

    const inferencePromise = ai.models.generateContent({
      model,
      contents: params.userPrompt,
      config: {
        systemInstruction: params.systemInstruction,
        responseMimeType: "application/json",
        ...(responseJsonSchema ? { responseJsonSchema } : {}),
        temperature: params.temperature ?? 0.2,
        abortSignal: controller.signal,
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        const timeoutErr = new Error("Gemini API request timed out");
        timeoutErr.name = "AbortError";
        reject(timeoutErr);
      }, timeoutMs);
    });

    const response = await Promise.race([inferencePromise, timeoutPromise]);
    if (!response.text) {
      logger.warn("ai.empty_response", { model });
      return {
        ok: false,
        code: "AI_INVALID_RESPONSE",
        status: 503,
        aiStatus: "unavailable",
        provider: "none",
        model,
        message: CAPABL_COPY.states.aiUnavailable,
      };
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(extractJsonObjectText(response.text));
    } catch {
      logger.warn("ai.invalid_json", {
        model,
        responseChars: response.text.length,
      });
      return {
        ok: false,
        code: "AI_INVALID_RESPONSE",
        status: 503,
        aiStatus: "unavailable",
        provider: "none",
        model,
        message: CAPABL_COPY.states.aiUnavailable,
      };
    }

    const validated = params.schema.safeParse(parsedJson);
    if (!validated.success) {
      logger.warn("ai.schema_validation_failed", {
        model,
        issueCount: validated.error.issues.length,
        issuePaths: validated.error.issues
          .slice(0, 6)
          .map((issue) => `${issue.path.join(".") || "root"}:${issue.code}`),
      });
      return {
        ok: false,
        code: "AI_INVALID_RESPONSE",
        status: 503,
        aiStatus: "unavailable",
        provider: "none",
        model,
        message: CAPABL_COPY.states.aiUnavailable,
      };
    }

    return {
      ok: true,
      data: validated.data,
      aiStatus: "completed",
      provider: "gemini",
      model,
    };
  } catch (err) {
    const errName = err instanceof Error ? err.name : "";
    const errMsg = err instanceof Error ? err.message : String(err);
    const status =
      typeof (err as { status?: unknown })?.status === "number"
        ? (err as { status: number }).status
        : undefined;

    if (errName === "AbortError" || /timed?\s*out/i.test(errMsg)) {
      logger.warn("ai.timeout", { model, timeoutMs });
      return {
        ok: false,
        code: "AI_TIMEOUT",
        status: 503,
        aiStatus: "unavailable",
        provider: "none",
        model,
        message:
          "AI analysis took too long to respond. Your work is saved—please try again in a moment.",
      };
    }

    if (status === 429 || /quota|rate\s*limit|resource_exhausted/i.test(errMsg)) {
      logger.warn("ai.rate_limited", { model, status: status ?? 429 });
      return {
        ok: false,
        code: "AI_RATE_LIMITED",
        status: 503,
        aiStatus: "unavailable",
        provider: "none",
        model,
        message:
          "Our AI service is handling high demand right now. Please wait a few seconds and try again.",
      };
    }

    logger.warn("ai.request_failed", {
      model,
      status: status ?? "unknown",
      errorName: errName || "Error",
      errorDetail: errMsg.replace(/AIza[A-Za-z0-9_-]+/g, "[REDACTED]").slice(0, 180),
    });
    return {
      ok: false,
      code: "AI_UNAVAILABLE",
      status: 503,
      aiStatus: "unavailable",
      provider: "none",
      model,
      message: CAPABL_COPY.states.aiUnavailable,
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function aiUnavailableNextResponse(
  failure: Extract<AiExecutionResult<unknown>, { ok: false }>,
  extra?: Record<string, unknown>
) {
  return NextResponse.json(
    {
      error: failure.message,
      code: failure.code,
      aiStatus: failure.aiStatus,
      provider: failure.provider,
      model: failure.model,
      ...extra,
    },
    { status: 503 }
  );
}

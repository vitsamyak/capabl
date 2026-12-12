import "server-only";
import { z } from "zod";
import { runStructuredGemini, type AiExecutionResult } from "@/lib/ai/client";
import { sanitizeUntrustedText } from "@/lib/ai/extract-skills";
import {
  WORKPLACE_TASK_TYPES,
  type WorkplaceTaskType,
} from "@/lib/assessments/workplace-types";
import { CANONICAL_DOMAINS } from "@/lib/twin/engine";

export { WORKPLACE_TASK_TYPES, type WorkplaceTaskType };

export const generatedScenarioSchema = z.object({
  title: z.string().trim().min(6).max(120),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  domain: z.enum(CANONICAL_DOMAINS),
  skillName: z.string().trim().min(2).max(60),
  stakeholder: z.string().trim().min(2).max(60),
  prompt: z.string().trim().min(30).max(900),
  contextBullets: z.array(z.string().trim().min(8).max(200)).min(2).max(5),
  rubricCriteria: z
    .array(
      z.object({
        name: z.string().trim().min(3).max(80),
        weight: z.number().int().min(10).max(70),
        guidance: z.string().trim().min(10).max(220),
      })
    )
    .length(3),
  estimatedMinutes: z.number().int().min(10).max(45).default(20),
});

export type GeneratedWorkplaceScenario = z.infer<typeof generatedScenarioSchema>;

export async function generateCustomWorkplaceScenario(params: {
  targetRole: string;
  taskType: WorkplaceTaskType;
  difficulty: "Easy" | "Medium" | "Hard";
  focusSkills?: string[];
}): Promise<AiExecutionResult<GeneratedWorkplaceScenario>> {
  const taskLabel =
    WORKPLACE_TASK_TYPES.find((t) => t.id === params.taskType)?.label ??
    "Engineering Problem";

  const systemInstruction = [
    "You design realistic, grounded workplace engineering simulations for candidates.",
    "Write clear, simple, practical English without buzzwords.",
    "Make the weights of the 3 rubricCriteria sum cleanly to 100.",
    `Allowed domains: ${CANONICAL_DOMAINS.join(", ")}.`,
    "Return valid JSON matching { title, difficulty, domain, skillName, stakeholder, prompt, contextBullets, rubricCriteria: [{ name, weight, guidance }], estimatedMinutes }.",
  ].join(" ");

  const focusList = params.focusSkills?.length
    ? params.focusSkills.slice(0, 4).join(", ")
    : "Core production engineering";

  const userPrompt = [
    `Task Category: ${taskLabel}`,
    `Target Job Role: ${sanitizeUntrustedText(params.targetRole)}`,
    `Requested Difficulty: ${params.difficulty}`,
    `Candidate Skill Focus Areas: ${sanitizeUntrustedText(focusList)}`,
    "Create one concise, realistic engineering scenario with concrete symptoms, numbers, or constraints.",
  ].join("\n");

  return runStructuredGemini({
    systemInstruction,
    userPrompt,
    schema: generatedScenarioSchema,
    temperature: 0.4,
    timeoutMs: 22_000,
  });
}

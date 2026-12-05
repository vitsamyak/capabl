import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const settingsPatchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  targetRole: z.string().trim().min(2).max(100).optional(),
  bio: z.string().trim().max(500).optional(),
  image: z.string().trim().max(500).nullable().optional(),
  isPublic: z.boolean().optional(),
  publicHandle: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,32}$/, "Handle must be 3-32 lowercase letters, numbers, or hyphens")
    .optional(),
  notifyAssessments: z.boolean().optional(),
  notifyTwinUpdates: z.boolean().optional(),
  notifyRecruiters: z.boolean().optional(),
  twoFactorEnabled: z.boolean().optional(),
  accentColor: z.enum(["#C6B99F", "#91A58C", "#C6A56B"]).optional(),
  currentPassword: z.string().min(1).optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === "http:" || u.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must start with http:// or https://" }
  );

export const onboardingPatchSchema = z.object({
  onboardingStep: z.number().int().min(1).max(8).optional(),
  onboardingCompleted: z.boolean().optional(),
  name: z.string().trim().min(2).max(80).optional(),
  location: z.string().trim().max(120).optional(),
  headline: z.string().trim().max(160).optional(),
  educationInstitution: z.string().trim().max(160).optional(),
  educationDegree: z.string().trim().max(160).optional(),
  graduationYear: z.string().trim().max(20).optional(),
  targetRole: z.string().trim().min(2).max(100).optional(),
  selectedSkills: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
});

export const evidenceCreateSchema = z.object({
  type: z.enum(["project", "certificate"]),
  title: z.string().trim().min(2, "Title is required").max(160),
  subtitle: z.string().trim().max(240).optional().or(z.literal("")),
  sourceUrl: safeHttpUrlSchema.optional().or(z.literal("")),
  metadata: z
    .object({
      summary: z.string().trim().max(1000).optional(),
      techStack: z.array(z.string().trim().min(1).max(50)).max(15).optional(),
      issuer: z.string().trim().max(120).optional(),
      credentialId: z.string().trim().max(120).optional(),
      issuedYear: z.string().trim().max(20).optional(),
    })
    .optional(),
});

export const SUPPORTED_ARENA_LANGUAGES = [
  "typescript",
  "javascript",
  "python",
  "go",
] as const;

export type ArenaLanguage = (typeof SUPPORTED_ARENA_LANGUAGES)[number];

export const arenaExecuteSchema = z.object({
  challengeSlug: z.string().trim().min(2).max(100),
  language: z.enum(SUPPORTED_ARENA_LANGUAGES),
  code: z
    .string()
    .min(1, "Solution code cannot be empty")
    .max(32000, "Submission exceeds 32,000 character limit"),
});

export const workplaceSubmitSchema = z.object({
  challengeSlug: z.string().trim().min(2).max(100),
  architectureChoice: z
    .string()
    .trim()
    .min(20, "Provide your architectural diagnosis / root-cause choice (min 20 chars)")
    .max(4000),
  tradeoffs: z
    .string()
    .trim()
    .min(20, "Explain engineering trade-offs & risks (min 20 chars)")
    .max(4000),
  executionPlan: z
    .string()
    .trim()
    .min(20, "Outline concrete rollout / verification steps (min 20 chars)")
    .max(4000),
});

export function buildDefaultHandle(name: string, suffix: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20);
  return `${base || "member"}-${suffix.slice(0, 6).toLowerCase()}`;
}

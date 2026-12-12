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
  totpCode: z.string().trim().max(32).optional(),
  backupCode: z.string().trim().max(32).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20, "Invalid reset token").max(256),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export const twoFactorVerifySchema = z.object({
  code: z.string().trim().min(6, "Enter a 6-digit authentication code").max(32),
});

export const twoFactorDisableSchema = z.object({
  currentPassword: z.string().optional(),
  code: z.string().trim().min(6, "Enter a TOTP or recovery code").max(32),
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
  "c",
  "cpp",
  "java",
  "python",
  "javascript",
  "typescript",
  "go",
  "rust",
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

export const INTERVIEW_DIFFICULTIES = ["Medium", "Hard", "Staff"] as const;
export type InterviewDifficulty = (typeof INTERVIEW_DIFFICULTIES)[number];

export const INTERVIEW_CATEGORIES = [
  "System Design",
  "Backend & APIs",
  "Frontend Architecture",
  "Cloud & Infrastructure",
  "AI & Data Systems",
  "Behavioral & Leadership",
] as const;
export type InterviewCategory = (typeof INTERVIEW_CATEGORIES)[number];

export const interviewStartSchema = z.object({
  targetRole: z.string().trim().min(2).max(100).default("Senior Full-Stack Engineer"),
  difficulty: z.enum(INTERVIEW_DIFFICULTIES).default("Hard"),
  durationMinutes: z.number().int().min(10).max(60).default(30),
  category: z.enum(INTERVIEW_CATEGORIES).default("System Design"),
});

export const interviewTurnSchema = z.object({
  sessionId: z.string().trim().min(4).max(80),
  response: z
    .string()
    .trim()
    .min(10, "Provide a technical response of at least 10 characters")
    .max(8000, "Response exceeds 8,000 character limit"),
});

export const interviewCompleteSchema = z.object({
  sessionId: z.string().trim().min(4).max(80),
});

export const ROADMAP_TARGET_ROLES = [
  "Senior Full-Stack Engineer",
  "Staff Platform Engineer",
  "AI Systems Architect",
  "Backend Distributed Systems Engineer",
] as const;

export const roadmapGenerateSchema = z.object({
  targetRole: z.string().trim().min(2).max(100).optional(),
  weeklyHours: z.number().int().min(2).max(40).default(8),
  regenerate: z.boolean().default(true),
});

export const milestoneTaskToggleSchema = z.object({
  taskId: z.string().trim().min(4).max(80),
  completed: z.boolean(),
});

export const problemListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  tab: z
    .enum(["recommended", "all", "daily", "recent", "random"])
    .default("all"),
  search: z.string().trim().max(120).default(""),
  difficulty: z.enum(["all", "Easy", "Medium"]).default("all"),
  topic: z.string().trim().max(64).default("all"),
  source: z.string().trim().max(80).default("all"),
  status: z.enum(["all", "solved", "attempted", "unsolved"]).default("all"),
  sort: z
    .enum(["default", "title", "difficulty", "recent", "acceptance"])
    .default("default"),
  includeMetadataOnly: z.enum(["true", "false"]).default("false"),
});

export const problemExecuteSchema = z
  .object({
    problemId: z.string().trim().min(2).max(100).optional(),
    slug: z.string().trim().min(2).max(120).optional(),
    language: z.enum(SUPPORTED_ARENA_LANGUAGES),
    code: z
      .string()
      .min(1, "Solution code cannot be empty")
      .max(32000, "Submission exceeds 32,000 character limit"),
    timeTakenSec: z.number().int().min(0).max(86400).optional(),
  })
  .refine((data) => Boolean(data.problemId || data.slug), {
    message: "Provide problemId or slug.",
  });

export function buildDefaultHandle(name: string, suffix: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20);
  return `${base || "member"}-${suffix.slice(0, 6).toLowerCase()}`;
}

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
  accentColor: z.enum(["#4055ff", "#bcc2ff", "#ffb59a"]).optional(),
  currentPassword: z.string().min(1).optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

export function buildDefaultHandle(name: string, suffix: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20);
  return `${base || "member"}-${suffix.slice(0, 6).toLowerCase()}`;
}

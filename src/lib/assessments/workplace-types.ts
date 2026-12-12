/**
 * Client-safe workplace simulation task options and type definitions.
 * Shared across Server API routes and Client Components without importing
 * Prisma, server AI clients, or database modules.
 */
export const WORKPLACE_TASK_TYPES = [
  { id: "bugfix", label: "Debug a broken API" },
  { id: "pr_review", label: "Review a Pull Request" },
  { id: "db_schema", label: "Design a database schema" },
  { id: "performance", label: "Fix a slow system bottleneck" },
  { id: "frontend", label: "Fix a frontend UI bug" },
  { id: "docs", label: "Write clear technical documentation" },
  { id: "architecture", label: "Design a scalable system" },
] as const;

export type WorkplaceTaskType = (typeof WORKPLACE_TASK_TYPES)[number]["id"];

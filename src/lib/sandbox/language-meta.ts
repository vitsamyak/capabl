import type { BrandIconName } from "@/components/brand/BrandIcons";
import {
  SUPPORTED_ARENA_LANGUAGES,
  type ArenaLanguage,
} from "@/lib/validation";

export type { ArenaLanguage };
export { SUPPORTED_ARENA_LANGUAGES };

export type SandboxVerdict =
  | "Accepted"
  | "Wrong Answer"
  | "Compilation Error"
  | "Runtime Error"
  | "Time Limit Exceeded"
  | "Memory Limit Exceeded"
  | "Internal Execution Error";

export interface SandboxOperationStep {
  op: "init" | "call" | "fn";
  method?: string;
  fnName?: string;
  args?: unknown[];
  expectReturn?: boolean;
}

export interface SandboxTestCase {
  id: string;
  name: string;
  kind?: "expression" | "stdio" | "function" | "operations";
  expression?: string;
  expected?: unknown;
  stdin?: string;
  expectedStdout?: string;
  fnName?: string;
  args?: unknown[];
  className?: string;
  operations?: SandboxOperationStep[];
  hidden?: boolean;
}

export interface SandboxTestCaseResult {
  id: string;
  name: string;
  passed: boolean;
  actual?: string;
  expected?: string;
  error?: string;
  durationMs: number;
  memoryKb?: number | null;
}

export type SandboxExecutionMode =
  | "remote-sandbox"
  | "judge0-sandbox"
  | "local-dev-sandbox"
  | "node-permission-sandbox"
  | "unavailable";

export interface SandboxExecutionResponse {
  status: "passed" | "failed" | "timeout" | "error" | "sandbox_unavailable";
  verdict: SandboxVerdict;
  mode: SandboxExecutionMode;
  language: ArenaLanguage;
  runtimeVersion?: string;
  passedCount: number;
  totalCount: number;
  results: SandboxTestCaseResult[];
  stdout: string;
  stderr: string;
  compileError?: string;
  runtimeError?: string;
  durationMs: number;
  memoryKb?: number | null;
  error?: string;
}

export interface ArenaLanguageUiMeta {
  id: ArenaLanguage;
  label: string;
  shortLabel: string;
  runtimeLabel: string;
  monacoId: string;
  brandIcon: BrandIconName;
  extension: string;
  compiled: boolean;
  defaultTabSize: 2 | 4;
}

export interface VerifiedLanguageCapability extends ArenaLanguageUiMeta {
  available: boolean;
  verifiedVersion: string | null;
  unavailableReason?: string;
}

export const ARENA_LANGUAGE_UI_META: Record<ArenaLanguage, ArenaLanguageUiMeta> = {
  c: {
    id: "c",
    label: "C",
    shortLabel: "C17",
    runtimeLabel: "GCC C17",
    monacoId: "c",
    brandIcon: "c",
    extension: ".c",
    compiled: true,
    defaultTabSize: 4,
  },
  cpp: {
    id: "cpp",
    label: "C++",
    shortLabel: "C++20",
    runtimeLabel: "GCC C++20",
    monacoId: "cpp",
    brandIcon: "cpp",
    extension: ".cpp",
    compiled: true,
    defaultTabSize: 4,
  },
  java: {
    id: "java",
    label: "Java",
    shortLabel: "Java 21",
    runtimeLabel: "OpenJDK 21",
    monacoId: "java",
    brandIcon: "java",
    extension: ".java",
    compiled: true,
    defaultTabSize: 4,
  },
  python: {
    id: "python",
    label: "Python",
    shortLabel: "Python 3",
    runtimeLabel: "CPython 3.12+",
    monacoId: "python",
    brandIcon: "python",
    extension: ".py",
    compiled: false,
    defaultTabSize: 4,
  },
  javascript: {
    id: "javascript",
    label: "JavaScript",
    shortLabel: "JS",
    runtimeLabel: "Node.js 22+",
    monacoId: "javascript",
    brandIcon: "javascript",
    extension: ".js",
    compiled: false,
    defaultTabSize: 2,
  },
  typescript: {
    id: "typescript",
    label: "TypeScript",
    shortLabel: "TS",
    runtimeLabel: "tsc + Node.js",
    monacoId: "typescript",
    brandIcon: "typescript",
    extension: ".ts",
    compiled: true,
    defaultTabSize: 2,
  },
  go: {
    id: "go",
    label: "Go",
    shortLabel: "Go",
    runtimeLabel: "Go 1.23+",
    monacoId: "go",
    brandIcon: "go",
    extension: ".go",
    compiled: true,
    defaultTabSize: 4,
  },
  rust: {
    id: "rust",
    label: "Rust",
    shortLabel: "Rust",
    runtimeLabel: "Rust Stable",
    monacoId: "rust",
    brandIcon: "rust",
    extension: ".rs",
    compiled: true,
    defaultTabSize: 4,
  },
};

export const ARENA_LANGUAGE_ORDER: readonly ArenaLanguage[] = SUPPORTED_ARENA_LANGUAGES;

export function isSupportedArenaLanguage(
  lang: string | null | undefined
): lang is ArenaLanguage {
  return (
    typeof lang === "string" &&
    (SUPPORTED_ARENA_LANGUAGES as readonly string[]).includes(lang)
  );
}

export function deriveVerdictFromExecution(params: {
  status: SandboxExecutionResponse["status"];
  passedCount: number;
  totalCount: number;
  compileError?: string;
  runtimeError?: string;
  memoryExceeded?: boolean;
  results?: SandboxTestCaseResult[];
}): SandboxVerdict {
  if (params.status === "sandbox_unavailable") {
    return "Internal Execution Error";
  }
  if (params.compileError && params.compileError.trim().length > 0) {
    return "Compilation Error";
  }
  if (params.memoryExceeded) {
    return "Memory Limit Exceeded";
  }
  if (params.status === "timeout") {
    return "Time Limit Exceeded";
  }
  if (params.status === "error") {
    return params.runtimeError ? "Runtime Error" : "Internal Execution Error";
  }
  if (params.status === "passed" && params.totalCount > 0 && params.passedCount === params.totalCount) {
    return "Accepted";
  }
  if (
    params.passedCount === 0 &&
    params.results &&
    params.results.length > 0 &&
    params.results.every((r) => !r.passed && Boolean(r.error))
  ) {
    return "Runtime Error";
  }
  return "Wrong Answer";
}

import "server-only";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  ARENA_LANGUAGE_ORDER,
  ARENA_LANGUAGE_UI_META,
  type ArenaLanguage,
  type SandboxTestCase,
  type VerifiedLanguageCapability,
} from "@/lib/sandbox/language-meta";

export type InferredValueType =
  | "int"
  | "double"
  | "bool"
  | "string"
  | "int[]"
  | "double[]"
  | "bool[]"
  | "string[]"
  | "int[][]"
  | "double[][]"
  | "bool[][]"
  | "string[][]"
  | "int[][][]"
  | "string[][][]"
  | "empty[]"
  | "dynamic";

export interface InferredFunctionSignature {
  fnName: string;
  camelName: string;
  snakeName: string;
  paramNames: string[];
  paramTypes: InferredValueType[];
  returnType: InferredValueType;
  isStaticTyped: boolean;
  isCCompatible: boolean;
}

export interface ServerLanguageExecutionConfig {
  id: ArenaLanguage;
  compiled: boolean;
  compileTimeoutMs: number;
  execTimeoutMs: number;
  memoryMb: number;
  judge0LanguageId: number;
  binaryNames: string[];
}

export const SERVER_LANGUAGE_CONFIGS: Record<
  ArenaLanguage,
  ServerLanguageExecutionConfig
> = {
  c: {
    id: "c",
    compiled: true,
    compileTimeoutMs: 10_000,
    execTimeoutMs: 3500,
    memoryMb: 128,
    judge0LanguageId: 50, // C (GCC 9.2.0 / C17)
    binaryNames: ["gcc", "clang"],
  },
  cpp: {
    id: "cpp",
    compiled: true,
    compileTimeoutMs: 12_000,
    execTimeoutMs: 3500,
    memoryMb: 128,
    judge0LanguageId: 54, // C++ (GCC 9.2.0 / C++20)
    binaryNames: ["g++", "clang++"],
  },
  java: {
    id: "java",
    compiled: true,
    compileTimeoutMs: 12_000,
    execTimeoutMs: 3500,
    memoryMb: 256,
    judge0LanguageId: 91, // Java (JDK 17/21)
    binaryNames: ["javac", "java"],
  },
  python: {
    id: "python",
    compiled: false,
    compileTimeoutMs: 0,
    execTimeoutMs: 2500,
    memoryMb: 128,
    judge0LanguageId: 71, // Python (3.8+ / 3.12)
    binaryNames: ["python3"],
  },
  javascript: {
    id: "javascript",
    compiled: false,
    compileTimeoutMs: 0,
    execTimeoutMs: 2500,
    memoryMb: 128,
    judge0LanguageId: 93, // JavaScript (Node.js)
    binaryNames: ["node"],
  },
  typescript: {
    id: "typescript",
    compiled: true,
    compileTimeoutMs: 10_000,
    execTimeoutMs: 2500,
    memoryMb: 128,
    judge0LanguageId: 94, // TypeScript
    binaryNames: ["node"],
  },
  go: {
    id: "go",
    compiled: true,
    compileTimeoutMs: 12_000,
    execTimeoutMs: 3500,
    memoryMb: 128,
    judge0LanguageId: 95, // Go
    binaryNames: ["go"],
  },
  rust: {
    id: "rust",
    compiled: true,
    compileTimeoutMs: 15_000,
    execTimeoutMs: 3500,
    memoryMb: 256,
    judge0LanguageId: 73, // Rust
    binaryNames: ["rustc"],
  },
};

export function toCamelCase(name: string): string {
  return name.replace(/_([a-zA-Z0-9])/g, (_, ch: string) => ch.toUpperCase());
}

export function toSnakeCase(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[-\s]+/g, "_")
    .toLowerCase();
}

export function toPascalCase(name: string): string {
  const camel = toCamelCase(name);
  return camel ? camel.charAt(0).toUpperCase() + camel.slice(1) : "Solve";
}

function inferJsonValueType(value: unknown): InferredValueType {
  if (typeof value === "boolean") return "bool";
  if (typeof value === "string") return "string";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return "dynamic";
    return Number.isInteger(value) ? "int" : "double";
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return "empty[]";
    let merged: InferredValueType | null = null;
    for (const item of value) {
      const itemType = inferJsonValueType(item);
      merged = merged ? mergeInferredTypes(merged, itemType) : itemType;
      if (merged === "dynamic") return "dynamic";
    }
    if (!merged || merged === "empty[]") return "dynamic";
    if (merged === "int") return "int[]";
    if (merged === "double") return "double[]";
    if (merged === "bool") return "bool[]";
    if (merged === "string") return "string[]";
    if (merged === "int[]") return "int[][]";
    if (merged === "double[]") return "double[][]";
    if (merged === "bool[]") return "bool[][]";
    if (merged === "string[]") return "string[][]";
    if (merged === "int[][]") return "int[][][]";
    if (merged === "string[][]") return "string[][][]";
    return "dynamic";
  }
  return "dynamic";
}

export function mergeInferredTypes(
  a: InferredValueType,
  b: InferredValueType
): InferredValueType {
  if (a === b) return a;
  if (a === "dynamic" || b === "dynamic") return "dynamic";
  if (a === "empty[]" && b.endsWith("[]")) return b;
  if (b === "empty[]" && a.endsWith("[]")) return a;
  if ((a === "int" && b === "double") || (a === "double" && b === "int")) {
    return "double";
  }
  if ((a === "int[]" && b === "double[]") || (a === "double[]" && b === "int[]")) {
    return "double[]";
  }
  if ((a === "int[][]" && b === "double[][]") || (a === "double[][]" && b === "int[][]")) {
    return "double[][]";
  }
  return "dynamic";
}

function finalizeInferredType(t: InferredValueType): InferredValueType {
  return t === "empty[]" ? "int[]" : t;
}

const C_ALLOWED_PARAM_TYPES = new Set<InferredValueType>([
  "int",
  "double",
  "bool",
  "string",
  "int[]",
  "double[]",
  "bool[]",
  "string[]",
]);

const C_ALLOWED_RETURN_TYPES = new Set<InferredValueType>([
  "int",
  "double",
  "bool",
  "string",
]);

const RESERVED_IDENTIFIERS = new Set([
  "in",
  "out",
  "list",
  "str",
  "int",
  "float",
  "double",
  "char",
  "bool",
  "string",
  "map",
  "set",
  "type",
  "func",
  "fn",
  "let",
  "mut",
  "ref",
  "return",
  "class",
  "struct",
  "public",
  "static",
  "void",
  "main",
  "switch",
  "case",
  "default",
  "continue",
  "break",
  "for",
  "while",
  "if",
  "else",
  "new",
  "delete",
  "match",
  "impl",
  "mod",
  "use",
  "package",
  "import",
]);

function sanitizeParamName(raw: string, index: number): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_]/g, "");
  const base = cleaned && /^[A-Za-z_]/.test(cleaned) ? cleaned : `arg${index}`;
  if (RESERVED_IDENTIFIERS.has(base.toLowerCase())) {
    return `${base}Val`;
  }
  return base;
}

function extractParamNamesFromStarter(starterCode: unknown): string[] {
  if (!starterCode || typeof starterCode !== "object") return [];
  const rec = starterCode as Record<string, unknown>;
  const py = typeof rec.python === "string" ? rec.python : "";
  const pyMatch = py.match(/def\s+[A-Za-z0-9_]+\s*\(([^)]*)\)/);
  if (pyMatch?.[1]) {
    const names = pyMatch[1]
      .split(",")
      .map((p) => p.split(":")[0].split("=")[0].trim())
      .filter(Boolean);
    if (names.length > 0) return names;
  }
  const ts = typeof rec.typescript === "string" ? rec.typescript : "";
  const tsMatch = ts.match(/function\s+[A-Za-z0-9_$]+\s*\(([^)]*)\)/);
  if (tsMatch?.[1]) {
    const names = tsMatch[1]
      .split(",")
      .map((p) => p.split(":")[0].split("=")[0].trim())
      .filter(Boolean);
    if (names.length > 0) return names;
  }
  return [];
}

export function inferFunctionSignature(params: {
  testCases: SandboxTestCase[];
  starterCode?: unknown;
}): InferredFunctionSignature | null {
  const fnCase = params.testCases.find((tc) => tc.fnName);
  if (!fnCase?.fnName) return null;

  const fnName = fnCase.fnName;
  const camelName = toCamelCase(fnName);
  const snakeName = toSnakeCase(fnName);
  const maxArity = params.testCases.reduce(
    (max, tc) => Math.max(max, Array.isArray(tc.args) ? tc.args.length : 0),
    0
  );

  const paramTypes: InferredValueType[] = Array.from(
    { length: maxArity },
    () => "empty[]"
  );
  const hasParamSeen = Array.from({ length: maxArity }, () => false);
  let returnType: InferredValueType | null = null;

  for (const tc of params.testCases) {
    const args = Array.isArray(tc.args) ? tc.args : [];
    for (let i = 0; i < maxArity; i++) {
      const inferred = inferJsonValueType(args[i]);
      if (!hasParamSeen[i]) {
        paramTypes[i] = inferred;
        hasParamSeen[i] = true;
      } else {
        paramTypes[i] = mergeInferredTypes(paramTypes[i], inferred);
      }
    }
    const retInferred = inferJsonValueType(tc.expected);
    returnType = returnType ? mergeInferredTypes(returnType, retInferred) : retInferred;
  }

  const finalParamTypes = paramTypes.map(finalizeInferredType);
  const finalReturnType = finalizeInferredType(returnType ?? "dynamic");

  const extractedNames = extractParamNamesFromStarter(params.starterCode);
  const paramNames = Array.from({ length: maxArity }, (_, idx) =>
    sanitizeParamName(extractedNames[idx] ?? `arg${idx}`, idx)
  );

  const isStaticTyped =
    finalReturnType !== "dynamic" &&
    finalParamTypes.every((t) => t !== "dynamic");

  const isCCompatible =
    isStaticTyped &&
    C_ALLOWED_RETURN_TYPES.has(finalReturnType) &&
    finalParamTypes.every((t) => C_ALLOWED_PARAM_TYPES.has(t));

  return {
    fnName,
    camelName,
    snakeName,
    paramNames,
    paramTypes: finalParamTypes,
    returnType: finalReturnType,
    isStaticTyped,
    isCCompatible,
  };
}

function cppType(t: InferredValueType): string {
  switch (t) {
    case "int":
      return "long long";
    case "double":
      return "double";
    case "bool":
      return "bool";
    case "string":
      return "std::string";
    case "int[]":
      return "std::vector<long long>";
    case "double[]":
      return "std::vector<double>";
    case "bool[]":
      return "std::vector<bool>";
    case "string[]":
      return "std::vector<std::string>";
    case "int[][]":
      return "std::vector<std::vector<long long>>";
    case "double[][]":
      return "std::vector<std::vector<double>>";
    case "bool[][]":
      return "std::vector<std::vector<bool>>";
    case "string[][]":
      return "std::vector<std::vector<std::string>>";
    case "int[][][]":
      return "std::vector<std::vector<std::vector<long long>>>";
    case "string[][][]":
      return "std::vector<std::vector<std::vector<std::string>>>";
    default:
      return "std::string";
  }
}

function cppDefaultReturn(t: InferredValueType): string {
  switch (t) {
    case "int":
      return "0";
    case "double":
      return "0.0";
    case "bool":
      return "false";
    case "string":
      return "\"\"";
    default:
      return "{}";
  }
}

function javaType(t: InferredValueType): string {
  switch (t) {
    case "int":
      return "long";
    case "double":
      return "double";
    case "bool":
      return "boolean";
    case "string":
      return "String";
    case "int[]":
      return "long[]";
    case "double[]":
      return "double[]";
    case "bool[]":
      return "boolean[]";
    case "string[]":
      return "String[]";
    case "int[][]":
      return "long[][]";
    case "double[][]":
      return "double[][]";
    case "bool[][]":
      return "boolean[][]";
    case "string[][]":
      return "String[][]";
    case "int[][][]":
      return "long[][][]";
    case "string[][][]":
      return "String[][][]";
    default:
      return "Object";
  }
}

function javaDefaultReturn(t: InferredValueType): string {
  switch (t) {
    case "int":
      return "0L";
    case "double":
      return "0.0";
    case "bool":
      return "false";
    case "string":
      return "\"\"";
    case "int[]":
      return "new long[0]";
    case "double[]":
      return "new double[0]";
    case "bool[]":
      return "new boolean[0]";
    case "string[]":
      return "new String[0]";
    case "int[][]":
      return "new long[0][0]";
    case "double[][]":
      return "new double[0][0]";
    case "bool[][]":
      return "new boolean[0][0]";
    case "string[][]":
      return "new String[0][0]";
    case "int[][][]":
      return "new long[0][0][0]";
    case "string[][][]":
      return "new String[0][0][0]";
    default:
      return "null";
  }
}

function goType(t: InferredValueType): string {
  switch (t) {
    case "int":
      return "int64";
    case "double":
      return "float64";
    case "bool":
      return "bool";
    case "string":
      return "string";
    case "int[]":
      return "[]int64";
    case "double[]":
      return "[]float64";
    case "bool[]":
      return "[]bool";
    case "string[]":
      return "[]string";
    case "int[][]":
      return "[][]int64";
    case "double[][]":
      return "[][]float64";
    case "bool[][]":
      return "[][]bool";
    case "string[][]":
      return "[][]string";
    case "int[][][]":
      return "[][][]int64";
    case "string[][][]":
      return "[][][]string";
    default:
      return "any";
  }
}

function goDefaultReturn(t: InferredValueType): string {
  switch (t) {
    case "int":
      return "0";
    case "double":
      return "0.0";
    case "bool":
      return "false";
    case "string":
      return "\"\"";
    default:
      return "nil";
  }
}

function rustType(t: InferredValueType): string {
  switch (t) {
    case "int":
      return "i64";
    case "double":
      return "f64";
    case "bool":
      return "bool";
    case "string":
      return "String";
    case "int[]":
      return "Vec<i64>";
    case "double[]":
      return "Vec<f64>";
    case "bool[]":
      return "Vec<bool>";
    case "string[]":
      return "Vec<String>";
    case "int[][]":
      return "Vec<Vec<i64>>";
    case "double[][]":
      return "Vec<Vec<f64>>";
    case "bool[][]":
      return "Vec<Vec<bool>>";
    case "string[][]":
      return "Vec<Vec<String>>";
    case "int[][][]":
      return "Vec<Vec<Vec<i64>>>";
    case "string[][][]":
      return "Vec<Vec<Vec<String>>>";
    default:
      return "String";
  }
}

function rustDefaultReturn(t: InferredValueType): string {
  switch (t) {
    case "int":
      return "0";
    case "double":
      return "0.0";
    case "bool":
      return "false";
    case "string":
      return "String::new()";
    default:
      return "Vec::new()";
  }
}

function cType(t: InferredValueType): string {
  switch (t) {
    case "int":
      return "long long";
    case "double":
      return "double";
    case "bool":
      return "bool";
    case "string":
      return "const char*";
    case "int[]":
      return "const long long*";
    case "double[]":
      return "const double*";
    case "bool[]":
      return "const bool*";
    case "string[]":
      return "const char* const*";
    default:
      return "long long";
  }
}

function cDefaultReturn(t: InferredValueType): string {
  switch (t) {
    case "int":
      return "0";
    case "double":
      return "0.0";
    case "bool":
      return "false";
    case "string":
      return "\"\"";
    default:
      return "0";
  }
}

function tsType(t: InferredValueType): string {
  switch (t) {
    case "int":
    case "double":
      return "number";
    case "bool":
      return "boolean";
    case "string":
      return "string";
    case "int[]":
    case "double[]":
      return "number[]";
    case "bool[]":
      return "boolean[]";
    case "string[]":
      return "string[]";
    case "int[][]":
    case "double[][]":
      return "number[][]";
    case "bool[][]":
      return "boolean[][]";
    case "string[][]":
      return "string[][]";
    case "int[][][]":
      return "number[][][]";
    case "string[][][]":
      return "string[][][]";
    default:
      return "any";
  }
}

export function buildStdioStarterTemplates(): Record<ArenaLanguage, string> {
  return {
    c: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    // TODO: Read from stdin (scanf / fgets) and print result to stdout
    return 0;
}
`,
    cpp: `#include <iostream>
#include <string>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // TODO: Read from cin and write result to cout
    return 0;
}
`,
    java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        // TODO: Read input from br and print result via System.out.println(...)
    }
}
`,
    python: `import sys

def solve(input_str: str = "") -> str:
    lines = input_str.strip().splitlines()
    # TODO: Parse lines and return formatted output (or print directly)
    return ""

if __name__ == "__main__":
    raw = sys.stdin.read()
    out = solve(raw)
    if out:
        print(out)
`,
    javascript: `function solve(input) {
  const lines = input.trim().split(/\\r?\\n/);
  // TODO: Parse lines and return formatted stdout output
  void lines;
  return "";
}
`,
    typescript: `function solve(input: string): string {
  const lines = input.trim().split(/\\r?\\n/);
  // TODO: Parse lines and return formatted stdout output
  void lines;
  return "";
}
`,
    go: `package main

import (
\t"bufio"
\t"fmt"
\t"os"
)

func main() {
\tin := bufio.NewReader(os.Stdin)
\t_ = in
\t// TODO: Read from stdin and print output with fmt.Println
\tfmt.Println("")
}
`,
    rust: `use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    let _ = io::stdin().read_to_string(&mut input);
    // TODO: Parse input and write output with println!
}
`,
  };
}

export function buildFunctionStarterTemplates(
  sig: InferredFunctionSignature,
  existingStarter?: Record<string, string>
): Partial<Record<ArenaLanguage, string>> {
  const tsParams = sig.paramNames
    .map((name, i) => `${toCamelCase(name)}: ${tsType(sig.paramTypes[i])}`)
    .join(", ");
  const jsParams = sig.paramNames.map((name) => toCamelCase(name)).join(", ");
  const pyParams = sig.paramNames.map((name) => toSnakeCase(name)).join(", ");

  const templates: Partial<Record<ArenaLanguage, string>> = {
    typescript:
      existingStarter?.typescript ||
      `function ${sig.camelName}(${tsParams}): ${tsType(sig.returnType)} {\n  // TODO: Implement your solution\n  return ${
        sig.returnType === "bool"
          ? "false"
          : sig.returnType === "int" || sig.returnType === "double"
            ? "0"
            : sig.returnType === "string"
              ? '""'
              : sig.returnType.endsWith("[]")
                ? "[]"
                : "null as any"
      };\n}\n`,
    javascript:
      existingStarter?.javascript ||
      `function ${sig.camelName}(${jsParams}) {\n  // TODO: Implement your solution\n  return null;\n}\n`,
    python:
      existingStarter?.python ||
      `def ${sig.snakeName}(${pyParams}):\n    # TODO: Implement your solution\n    return None\n`,
  };

  if (sig.isStaticTyped) {
    const cppParams = sig.paramNames
      .map((name, i) => `${cppType(sig.paramTypes[i])} ${toCamelCase(name)}`)
      .join(", ");
    templates.cpp = `#include <vector>
#include <string>
using namespace std;

${cppType(sig.returnType)} ${sig.camelName}(${cppParams}) {
    // TODO: Implement your solution
    return ${cppDefaultReturn(sig.returnType)};
}
`;

    const javaParams = sig.paramNames
      .map((name, i) => `${javaType(sig.paramTypes[i])} ${toCamelCase(name)}`)
      .join(", ");
    templates.java = `import java.util.*;

class Solution {
    public ${javaType(sig.returnType)} ${sig.camelName}(${javaParams}) {
        // TODO: Implement your solution
        return ${javaDefaultReturn(sig.returnType)};
    }
}
`;

    const goFn = toPascalCase(sig.camelName);
    const goParams = sig.paramNames
      .map((name, i) => `${toCamelCase(name)} ${goType(sig.paramTypes[i])}`)
      .join(", ");
    templates.go = `package main

func ${goFn}(${goParams}) ${goType(sig.returnType)} {
\t// TODO: Implement your solution
\treturn ${goDefaultReturn(sig.returnType)}
}
`;

    const rustParams = sig.paramNames
      .map((name, i) => `${toSnakeCase(name)}: ${rustType(sig.paramTypes[i])}`)
      .join(", ");
    templates.rust = `pub fn ${sig.snakeName}(${rustParams}) -> ${rustType(sig.returnType)} {
    // TODO: Implement your solution
    ${rustDefaultReturn(sig.returnType)}
}
`;
  }

  if (sig.isCCompatible) {
    const cParamsList: string[] = [];
    sig.paramNames.forEach((name, i) => {
      const t = sig.paramTypes[i];
      const cname = toSnakeCase(name);
      cParamsList.push(`${cType(t)} ${cname}`);
      if (t.endsWith("[]")) {
        cParamsList.push(`int ${cname}_len`);
      }
    });
    const cParamsStr = cParamsList.length > 0 ? cParamsList.join(", ") : "void";
    templates.c = `#include <stdbool.h>
#include <stddef.h>

${cType(sig.returnType)} ${sig.snakeName}(${cParamsStr}) {
    // TODO: Implement your solution
    return ${cDefaultReturn(sig.returnType)};
}
`;
  }

  return templates;
}

export function resolveProblemLanguageCompatibility(params: {
  harnessType: string;
  sampleTestCases?: unknown;
  hiddenTestCases?: unknown;
  starterCode?: unknown;
  isRunnable?: boolean;
  metadataOnly?: boolean;
}): {
  supportedLanguages: ArenaLanguage[];
  starterCode: Partial<Record<ArenaLanguage, string>>;
  signature: InferredFunctionSignature | null;
} {
  if (params.metadataOnly || params.isRunnable === false || params.harnessType === "none") {
    return {
      supportedLanguages: [],
      starterCode: {},
      signature: null,
    };
  }

  const existingStarter =
    params.starterCode &&
    typeof params.starterCode === "object" &&
    !Array.isArray(params.starterCode)
      ? (params.starterCode as Record<string, string>)
      : {};

  if (params.harnessType === "stdio") {
    const stdioTemplates = buildStdioStarterTemplates();
    const merged: Partial<Record<ArenaLanguage, string>> = {};
    for (const lang of ARENA_LANGUAGE_ORDER) {
      merged[lang] = existingStarter[lang] || stdioTemplates[lang];
    }
    return {
      supportedLanguages: [...ARENA_LANGUAGE_ORDER],
      starterCode: merged,
      signature: null,
    };
  }

  const allCases = [
    ...(Array.isArray(params.sampleTestCases)
      ? (params.sampleTestCases as SandboxTestCase[])
      : []),
    ...(Array.isArray(params.hiddenTestCases)
      ? (params.hiddenTestCases as SandboxTestCase[])
      : []),
  ];

  const sig = inferFunctionSignature({
    testCases: allCases,
    starterCode: existingStarter,
  });

  if (!sig) {
    return {
      supportedLanguages: ["typescript", "javascript", "python"],
      starterCode: {
        typescript: existingStarter.typescript || "// Write your TypeScript solution",
        javascript: existingStarter.javascript || "// Write your JavaScript solution",
        python: existingStarter.python || "# Write your Python solution",
      },
      signature: null,
    };
  }

  const fnTemplates = buildFunctionStarterTemplates(sig, existingStarter);
  const supported: ArenaLanguage[] = [];
  if (sig.isCCompatible && fnTemplates.c) supported.push("c");
  if (sig.isStaticTyped) {
    supported.push("cpp", "java");
  }
  supported.push("python", "javascript", "typescript");
  if (sig.isStaticTyped) {
    supported.push("go", "rust");
  }

  return {
    supportedLanguages: supported,
    starterCode: fnTemplates,
    signature: sig,
  };
}

let cachedCapabilities: {
  expiresAt: number;
  cacheKey: string;
  capabilities: VerifiedLanguageCapability[];
} | null = null;

function probeBinaryVersion(
  binary: string,
  args: string[]
): { available: boolean; version: string | null } {
  try {
    const res = spawnSync(binary, args, {
      encoding: "utf8",
      timeout: 2500,
      shell: false,
      env: {
        NODE_ENV: "production",
        PATH: `${path.join(process.cwd(), "node_modules", ".bin")}:/opt/homebrew/bin:/usr/local/go/bin:/usr/local/bin:/usr/bin:/bin`,
      } as NodeJS.ProcessEnv,
    });
    if (res.error || res.status !== 0) {
      return { available: false, version: null };
    }
    const raw = `${res.stdout || ""}\n${res.stderr || ""}`.trim();
    const firstLine = raw.split(/\r?\n/)[0]?.trim() || null;
    return { available: true, version: firstLine };
  } catch {
    return { available: false, version: null };
  }
}

export function probeLocalHostCompilers(): VerifiedLanguageCapability[] {
  const tscBin = path.join(process.cwd(), "node_modules", ".bin", "tsc");
  const hasTsc = fs.existsSync(tscBin);
  const nodeProbe = probeBinaryVersion(process.execPath, ["--version"]);
  const tscProbe = hasTsc ? probeBinaryVersion(tscBin, ["--version"]) : { available: false, version: null };
  const pyProbe = probeBinaryVersion("python3", ["--version"]);
  const gccProbe = probeBinaryVersion("gcc", ["--version"]);
  const gppProbe = probeBinaryVersion("g++", ["--version"]);
  const javacProbe = probeBinaryVersion("javac", ["--version"]);
  const javaProbe = probeBinaryVersion("java", ["--version"]);
  const goProbe = probeBinaryVersion("go", ["version"]);
  const rustProbe = probeBinaryVersion("rustc", ["--version"]);

  const checkMap: Record<
    ArenaLanguage,
    { available: boolean; version: string | null; reason?: string }
  > = {
    c: gccProbe.available
      ? { available: true, version: gccProbe.version }
      : { available: false, version: null, reason: "GCC compiler not found on host." },
    cpp: gppProbe.available
      ? { available: true, version: gppProbe.version }
      : { available: false, version: null, reason: "G++ compiler not found on host." },
    java:
      javacProbe.available && javaProbe.available
        ? { available: true, version: javacProbe.version || javaProbe.version }
        : { available: false, version: null, reason: "OpenJDK javac/java not found on host." },
    python: pyProbe.available
      ? { available: true, version: pyProbe.version }
      : { available: false, version: null, reason: "Python 3 interpreter not found on host." },
    javascript: nodeProbe.available
      ? { available: true, version: `Node.js ${nodeProbe.version}` }
      : { available: false, version: null, reason: "Node.js runtime not found on host." },
    typescript:
      nodeProbe.available && tscProbe.available
        ? { available: true, version: `tsc ${tscProbe.version?.replace(/^Version\s+/i, "") || ""} + Node ${nodeProbe.version}` }
        : { available: false, version: null, reason: "TypeScript compiler (tsc) or Node.js not found." },
    go: goProbe.available
      ? { available: true, version: goProbe.version }
      : {
          available: false,
          version: null,
          reason: "Go compiler is not installed locally (available in remote container sandbox).",
        },
    rust: rustProbe.available
      ? { available: true, version: rustProbe.version }
      : {
          available: false,
          version: null,
          reason: "Rust compiler (rustc) is not installed locally (available in remote container sandbox).",
        },
  };

  return ARENA_LANGUAGE_ORDER.map((id) => {
    const meta = ARENA_LANGUAGE_UI_META[id];
    const probed = checkMap[id];
    return {
      ...meta,
      available: probed.available,
      verifiedVersion: probed.version,
      ...(probed.reason ? { unavailableReason: probed.reason } : {}),
    };
  });
}

function buildAllUnavailableCapabilities(reason: string): VerifiedLanguageCapability[] {
  return ARENA_LANGUAGE_ORDER.map((id) => ({
    ...ARENA_LANGUAGE_UI_META[id],
    available: false,
    verifiedVersion: null,
    unavailableReason: reason,
  }));
}

export async function getVerifiedSandboxCapabilities(options?: {
  bypassCache?: boolean;
}): Promise<VerifiedLanguageCapability[]> {
  const isProd = process.env.NODE_ENV === "production";
  const remoteUrl = process.env.SANDBOX_API_URL?.trim();
  const judge0Url = process.env.JUDGE0_API_URL?.trim();
  const providerPref = process.env.SANDBOX_PROVIDER?.trim().toLowerCase();
  const allowLocal = !isProd && process.env.ALLOW_LOCAL_SANDBOX === "true";

  const cacheKey = `${process.env.NODE_ENV || "dev"}|${providerPref || ""}|${remoteUrl || ""}|${judge0Url || ""}|${allowLocal}`;
  if (
    !options?.bypassCache &&
    cachedCapabilities &&
    cachedCapabilities.cacheKey === cacheKey &&
    cachedCapabilities.expiresAt > Date.now()
  ) {
    return cachedCapabilities.capabilities;
  }

  let capabilities: VerifiedLanguageCapability[];

  if (providerPref === "judge0" || (!remoteUrl && judge0Url)) {
    if (!judge0Url) {
      capabilities = buildAllUnavailableCapabilities(
        "Judge0 sandbox URL is not configured."
      );
    } else {
      capabilities = await probeJudge0Capabilities(judge0Url);
    }
  } else if (remoteUrl) {
    if (isProd && !process.env.SANDBOX_API_SECRET?.trim()) {
      capabilities = buildAllUnavailableCapabilities(
        "Remote sandbox authentication secret is not configured."
      );
    } else {
      capabilities = await probeRemoteRunnerCapabilities(remoteUrl);
    }
  } else if (isProd) {
    capabilities = buildAllUnavailableCapabilities(
      "Remote isolated sandbox is not configured in production."
    );
  } else if (allowLocal) {
    capabilities = probeLocalHostCompilers();
  } else {
    capabilities = buildAllUnavailableCapabilities(
      "Code execution sandbox is disabled in this environment."
    );
  }

  cachedCapabilities = {
    cacheKey,
    expiresAt: Date.now() + 30_000,
    capabilities,
  };
  return capabilities;
}

export function clearSandboxCapabilitiesCache(): void {
  cachedCapabilities = null;
}

async function probeRemoteRunnerCapabilities(
  remoteUrl: string
): Promise<VerifiedLanguageCapability[]> {
  try {
    const parsed = new URL(remoteUrl);
    const capUrl = new URL("/capabilities", `${parsed.protocol}//${parsed.host}`);
    const headers: Record<string, string> = {};
    if (process.env.SANDBOX_API_SECRET?.trim()) {
      headers.Authorization = `Bearer ${process.env.SANDBOX_API_SECRET.trim()}`;
    }
    const res = await fetch(capUrl.toString(), {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) {
      return buildAllUnavailableCapabilities(
        `Remote sandbox capability check returned HTTP ${res.status}.`
      );
    }
    const json = (await res.json()) as {
      languages?: Record<string, { available?: boolean; version?: string | null; reason?: string }>;
    };
    return ARENA_LANGUAGE_ORDER.map((id) => {
      const meta = ARENA_LANGUAGE_UI_META[id];
      const entry = json.languages?.[id];
      const available = Boolean(entry?.available);
      return {
        ...meta,
        available,
        verifiedVersion: available ? entry?.version || meta.runtimeLabel : null,
        ...(!available
          ? {
              unavailableReason:
                entry?.reason || `${meta.label} is not available in the remote sandbox.`,
            }
          : {}),
      };
    });
  } catch {
    return buildAllUnavailableCapabilities(
      "Remote sandbox worker is currently unreachable."
    );
  }
}

async function probeJudge0Capabilities(
  judge0Url: string
): Promise<VerifiedLanguageCapability[]> {
  try {
    const base = judge0Url.replace(/\/+$/, "");
    const headers: Record<string, string> = {};
    if (process.env.JUDGE0_API_KEY?.trim()) {
      headers["X-RapidAPI-Key"] = process.env.JUDGE0_API_KEY.trim();
    }
    if (process.env.JUDGE0_AUTH_TOKEN?.trim()) {
      headers["X-Auth-Token"] = process.env.JUDGE0_AUTH_TOKEN.trim();
    }
    const res = await fetch(`${base}/languages`, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) {
      return buildAllUnavailableCapabilities(
        `Judge0 language check returned HTTP ${res.status}.`
      );
    }
    const items = (await res.json()) as Array<{ id: number; name: string }>;
    const byId = new Map(items.map((item) => [item.id, item.name]));
    return ARENA_LANGUAGE_ORDER.map((id) => {
      const meta = ARENA_LANGUAGE_UI_META[id];
      const cfg = SERVER_LANGUAGE_CONFIGS[id];
      const name = byId.get(cfg.judge0LanguageId);
      const available = Boolean(name);
      return {
        ...meta,
        available,
        verifiedVersion: available ? name! : null,
        ...(!available
          ? {
              unavailableReason: `${meta.label} (Judge0 ID ${cfg.judge0LanguageId}) not enabled on Judge0 server.`,
            }
          : {}),
      };
    });
  } catch {
    return buildAllUnavailableCapabilities(
      "Judge0 sandbox server is currently unreachable."
    );
  }
}

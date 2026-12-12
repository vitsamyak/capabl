import "server-only";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  ARENA_LANGUAGE_UI_META,
  deriveVerdictFromExecution,
  type ArenaLanguage,
  type SandboxExecutionResponse,
  type SandboxTestCase,
  type SandboxTestCaseResult,
} from "@/lib/sandbox/language-meta";
import {
  inferFunctionSignature,
  SERVER_LANGUAGE_CONFIGS,
  toCamelCase,
  toPascalCase,
  toSnakeCase,
  type InferredFunctionSignature,
  type InferredValueType,
} from "@/lib/sandbox/languages";

const MAX_OUTPUT_BYTES = 65536;

function normalizeStdout(raw: string): string {
  return String(raw || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

function sanitizePathsInOutput(raw: string, workDir: string): string {
  if (!raw) return "";
  return raw
    .split(workDir)
    .join("/sandbox")
    .replace(/\/var\/folders\/[^\s:]+/g, "/sandbox")
    .replace(/\/tmp\/capabl-job-[^\s:]+/g, "/sandbox")
    .slice(0, 4000);
}

function detectMemoryLimitError(stderr: string, exitCode: number | null, signal: NodeJS.Signals | null): boolean {
  if (signal === "SIGKILL" && /memory|oom|killed/i.test(stderr)) return true;
  if (exitCode === 137 && /oom|memory/i.test(stderr)) return true;
  return (
    /OutOfMemoryError|Java heap space|std::bad_alloc|MemoryError|FATAL ERROR:.*heap limit|runtime: out of memory|memory allocation of \d+ bytes failed/i.test(
      stderr
    )
  );
}

function buildSanitizedPath(): string {
  const tscDir = path.join(process.cwd(), "node_modules", ".bin");
  return `${tscDir}:/opt/homebrew/bin:/usr/local/go/bin:/usr/local/bin:/usr/bin:/bin`;
}

function runProcess(params: {
  bin: string;
  args: string[];
  cwd: string;
  input?: string;
  timeoutMs: number;
  extraEnv?: Record<string, string>;
}) {
  return spawnSync(params.bin, params.args, {
    cwd: params.cwd,
    input: params.input,
    encoding: "utf8",
    timeout: params.timeoutMs,
    killSignal: "SIGKILL",
    maxBuffer: MAX_OUTPUT_BYTES,
    shell: false,
    env: {
      NODE_ENV: "production",
      PATH: buildSanitizedPath(),
      HOME: params.cwd,
      TMPDIR: params.cwd,
      LANG: "C.UTF-8",
      LC_ALL: "C.UTF-8",
      ...(params.extraEnv || {}),
    } as NodeJS.ProcessEnv,
  });
}

// ============================================================================
// Native Typed Literal & Harness Generators (C, C++, Java, Go, Rust)
// ============================================================================

function escapeCStr(s: string): string {
  return JSON.stringify(s);
}

function toCppLiteral(val: unknown, t: InferredValueType): string {
  switch (t) {
    case "int":
      return `${Math.trunc(Number(val))}LL`;
    case "double": {
      const n = Number(val);
      return Number.isInteger(n) ? `${n}.0` : String(n);
    }
    case "bool":
      return val ? "true" : "false";
    case "string":
      return `std::string(${escapeCStr(String(val ?? ""))})`;
    case "int[]":
    case "double[]":
    case "bool[]":
    case "string[]": {
      const elemT = t.slice(0, -2) as InferredValueType;
      const arr = Array.isArray(val) ? val : [];
      return `{${arr.map((x) => toCppLiteral(x, elemT)).join(", ")}}`;
    }
    case "int[][]":
    case "double[][]":
    case "bool[][]":
    case "string[][]": {
      const elemT = t.slice(0, -2) as InferredValueType;
      const arr = Array.isArray(val) ? val : [];
      return `{${arr.map((x) => toCppLiteral(x, elemT)).join(", ")}}`;
    }
    case "int[][][]":
    case "string[][][]": {
      const elemT = t.slice(0, -2) as InferredValueType;
      const arr = Array.isArray(val) ? val : [];
      return `{${arr.map((x) => toCppLiteral(x, elemT)).join(", ")}}`;
    }
    default:
      return escapeCStr(JSON.stringify(val));
  }
}

function toJavaLiteral(val: unknown, t: InferredValueType): string {
  switch (t) {
    case "int":
      return `${Math.trunc(Number(val))}L`;
    case "double": {
      const n = Number(val);
      return Number.isInteger(n) ? `${n}.0` : String(n);
    }
    case "bool":
      return val ? "true" : "false";
    case "string":
      return escapeCStr(String(val ?? ""));
    case "int[]": {
      const arr = Array.isArray(val) ? val : [];
      return `new long[]{${arr.map((x) => toJavaLiteral(x, "int")).join(", ")}}`;
    }
    case "double[]": {
      const arr = Array.isArray(val) ? val : [];
      return `new double[]{${arr.map((x) => toJavaLiteral(x, "double")).join(", ")}}`;
    }
    case "bool[]": {
      const arr = Array.isArray(val) ? val : [];
      return `new boolean[]{${arr.map((x) => toJavaLiteral(x, "bool")).join(", ")}}`;
    }
    case "string[]": {
      const arr = Array.isArray(val) ? val : [];
      return `new String[]{${arr.map((x) => toJavaLiteral(x, "string")).join(", ")}}`;
    }
    case "int[][]": {
      const arr = Array.isArray(val) ? val : [];
      return `new long[][]{${arr.map((x) => toJavaLiteral(x, "int[]")).join(", ")}}`;
    }
    case "double[][]": {
      const arr = Array.isArray(val) ? val : [];
      return `new double[][]{${arr.map((x) => toJavaLiteral(x, "double[]")).join(", ")}}`;
    }
    case "bool[][]": {
      const arr = Array.isArray(val) ? val : [];
      return `new boolean[][]{${arr.map((x) => toJavaLiteral(x, "bool[]")).join(", ")}}`;
    }
    case "string[][]": {
      const arr = Array.isArray(val) ? val : [];
      return `new String[][]{${arr.map((x) => toJavaLiteral(x, "string[]")).join(", ")}}`;
    }
    case "int[][][]": {
      const arr = Array.isArray(val) ? val : [];
      return `new long[][][]{${arr.map((x) => toJavaLiteral(x, "int[][]")).join(", ")}}`;
    }
    case "string[][][]": {
      const arr = Array.isArray(val) ? val : [];
      return `new String[][][]{${arr.map((x) => toJavaLiteral(x, "string[][]")).join(", ")}}`;
    }
    default:
      return "null";
  }
}

function toGoLiteral(val: unknown, t: InferredValueType): string {
  switch (t) {
    case "int":
      return `int64(${Math.trunc(Number(val))})`;
    case "double": {
      const n = Number(val);
      return `float64(${n})`;
    }
    case "bool":
      return val ? "true" : "false";
    case "string":
      return escapeCStr(String(val ?? ""));
    case "int[]":
    case "double[]":
    case "bool[]":
    case "string[]": {
      const elemT = t.slice(0, -2) as InferredValueType;
      const goElem =
        elemT === "int"
          ? "int64"
          : elemT === "double"
            ? "float64"
            : elemT === "bool"
              ? "bool"
              : "string";
      const arr = Array.isArray(val) ? val : [];
      return `[]${goElem}{${arr.map((x) => toGoLiteral(x, elemT)).join(", ")}}`;
    }
    case "int[][]":
    case "double[][]":
    case "bool[][]":
    case "string[][]": {
      const elemT = t.slice(0, -2) as InferredValueType;
      const goElem =
        elemT === "int[]"
          ? "[]int64"
          : elemT === "double[]"
            ? "[]float64"
            : elemT === "bool[]"
              ? "[]bool"
              : "[]string";
      const arr = Array.isArray(val) ? val : [];
      return `[]${goElem}{${arr.map((x) => toGoLiteral(x, elemT)).join(", ")}}`;
    }
    case "int[][][]":
    case "string[][][]": {
      const elemT = t.slice(0, -2) as InferredValueType;
      const goElem = elemT === "int[][]" ? "[][]int64" : "[][]string";
      const arr = Array.isArray(val) ? val : [];
      return `[]${goElem}{${arr.map((x) => toGoLiteral(x, elemT)).join(", ")}}`;
    }
    default:
      return "nil";
  }
}

function toRustLiteral(val: unknown, t: InferredValueType): string {
  switch (t) {
    case "int":
      return `${Math.trunc(Number(val))}i64`;
    case "double": {
      const n = Number(val);
      return Number.isInteger(n) ? `${n}.0f64` : `${n}f64`;
    }
    case "bool":
      return val ? "true" : "false";
    case "string":
      return `${escapeCStr(String(val ?? ""))}.to_string()`;
    case "int[]":
    case "double[]":
    case "bool[]":
    case "string[]":
    case "int[][]":
    case "double[][]":
    case "bool[][]":
    case "string[][]":
    case "int[][][]":
    case "string[][][]": {
      const elemT = t.slice(0, -2) as InferredValueType;
      const arr = Array.isArray(val) ? val : [];
      return `vec![${arr.map((x) => toRustLiteral(x, elemT)).join(", ")}]`;
    }
    default:
      return `String::new()`;
  }
}

function buildCppFunctionHarness(
  code: string,
  testCases: SandboxTestCase[],
  sig: InferredFunctionSignature,
  nonce: string
): string {
  const usesSolutionClass = /\bclass\s+Solution\b/.test(code);
  const fnRef = usesSolutionClass ? `Solution{}.${sig.camelName}` : sig.camelName;
  const casesCode = testCases
    .map((tc, idx) => {
      const args = Array.isArray(tc.args) ? tc.args : [];
      const argDecls = sig.paramTypes
        .map((pt, i) => {
          const cppT =
            pt === "int"
              ? "long long"
              : pt === "double"
                ? "double"
                : pt === "bool"
                  ? "bool"
                  : pt === "string"
                    ? "std::string"
                    : pt === "int[]"
                      ? "std::vector<long long>"
                      : pt === "double[]"
                        ? "std::vector<double>"
                        : pt === "bool[]"
                          ? "std::vector<bool>"
                          : pt === "string[]"
                            ? "std::vector<std::string>"
                            : pt === "int[][]"
                              ? "std::vector<std::vector<long long>>"
                              : pt === "double[][]"
                                ? "std::vector<std::vector<double>>"
                                : pt === "bool[][]"
                                  ? "std::vector<std::vector<bool>>"
                                  : pt === "string[][]"
                                    ? "std::vector<std::vector<std::string>>"
                                    : pt === "int[][][]"
                                      ? "std::vector<std::vector<std::vector<long long>>>"
                                      : "std::vector<std::vector<std::vector<std::string>>>";
          return `    ${cppT} _a${i} = ${toCppLiteral(args[i], pt)};`;
        })
        .join("\n");
      const callArgs = sig.paramTypes.map((_, i) => `_a${i}`).join(", ");
      const expLit = toCppLiteral(tc.expected, sig.returnType);
      const cmp =
        sig.returnType === "double"
          ? `std::fabs(_actual - _expected) <= 1e-6`
          : sig.returnType === "double[]"
            ? `__capabl_eq_vec_double(_actual, _expected)`
            : `_actual == _expected`;

      return `  {
    auto _t0 = std::chrono::steady_clock::now();
${argDecls}
    auto _actual = ${fnRef}(${callArgs});
    auto _expected = ${expLit};
    bool _ok = (${cmp});
    auto _ms = std::max<long long>(1, std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now() - _t0).count());
    std::cout << "\\n__CAPABL_CASE_${nonce}__" << ${idx} << "__" << (_ok ? 1 : 0) << "__" << _ms << "__" << __capabl_json(_actual) << "\\n";
  }`;
    })
    .join("\n");

  return `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
#include <cmath>
#include <chrono>
#include <sstream>
#include <iomanip>
#include <map>
#include <unordered_map>
#include <set>
#include <unordered_set>
#include <queue>
#include <stack>
#include <numeric>

${code}

static std::string __capabl_escape(const std::string& s) {
  std::string out = "\\"";
  for (unsigned char c : s) {
    if (c == '\\\\') out += "\\\\\\\\";
    else if (c == '"') out += "\\\\\\"";
    else if (c == '\\n') out += "\\\\n";
    else if (c == '\\r') out += "\\\\r";
    else if (c == '\\t') out += "\\\\t";
    else out += static_cast<char>(c);
  }
  out += "\\"";
  return out;
}
static std::string __capabl_json(long long v) { return std::to_string(v); }
static std::string __capabl_json(int v) { return std::to_string(v); }
static std::string __capabl_json(bool v) { return v ? "true" : "false"; }
static std::string __capabl_json(double v) {
  std::ostringstream os;
  os << std::setprecision(15) << v;
  return os.str();
}
static std::string __capabl_json(const std::string& v) { return __capabl_escape(v); }
template <typename T>
static std::string __capabl_json(const std::vector<T>& v) {
  std::string out = "[";
  for (size_t i = 0; i < v.size(); ++i) {
    if (i > 0) out += ",";
    out += __capabl_json(v[i]);
  }
  out += "]";
  return out;
}
static std::string __capabl_json(const std::vector<bool>& v) {
  std::string out = "[";
  for (size_t i = 0; i < v.size(); ++i) {
    if (i > 0) out += ",";
    out += (v[i] ? "true" : "false");
  }
  out += "]";
  return out;
}
static bool __capabl_eq_vec_double(const std::vector<double>& a, const std::vector<double>& b) {
  if (a.size() != b.size()) return false;
  for (size_t i = 0; i < a.size(); ++i) {
    if (std::fabs(a[i] - b[i]) > 1e-6) return false;
  }
  return true;
}

int main() {
${casesCode}
  return 0;
}
`;
}

function buildJavaFunctionHarness(
  code: string,
  testCases: SandboxTestCase[],
  sig: InferredFunctionSignature,
  nonce: string
): string {
  const sanitizedCode = code.replace(/\bpublic\s+class\s+/g, "class ");
  const hasSolutionClass = /\bclass\s+Solution\b/.test(sanitizedCode);
  const wrappedCode = hasSolutionClass
    ? sanitizedCode
    : `class Solution {\n${sanitizedCode}\n}`;

  const casesCode = testCases
    .map((tc, idx) => {
      const args = Array.isArray(tc.args) ? tc.args : [];
      const callArgs = sig.paramTypes
        .map((pt, i) => toJavaLiteral(args[i], pt))
        .join(", ");
      const expLit = toJavaLiteral(tc.expected, sig.returnType);
      const cmp =
        sig.returnType === "double"
          ? `Math.abs(_actual - _expected) <= 1e-6`
          : sig.returnType === "int" || sig.returnType === "bool"
            ? `_actual == _expected`
            : `Objects.deepEquals(_actual, _expected)`;
      const javaRet =
        sig.returnType === "int"
          ? "long"
          : sig.returnType === "double"
            ? "double"
            : sig.returnType === "bool"
              ? "boolean"
              : sig.returnType === "string"
                ? "String"
                : sig.returnType === "int[]"
                  ? "long[]"
                  : sig.returnType === "double[]"
                    ? "double[]"
                    : sig.returnType === "bool[]"
                      ? "boolean[]"
                      : sig.returnType === "string[]"
                        ? "String[]"
                        : sig.returnType === "int[][]"
                          ? "long[][]"
                          : sig.returnType === "double[][]"
                            ? "double[][]"
                            : sig.returnType === "bool[][]"
                              ? "boolean[][]"
                              : sig.returnType === "string[][]"
                                ? "String[][]"
                                : sig.returnType === "int[][][]"
                                  ? "long[][][]"
                                  : "String[][][]";

      return `    try {
      long _t0 = System.nanoTime();
      ${javaRet} _actual = _sol.${sig.camelName}(${callArgs});
      ${javaRet} _expected = ${expLit};
      boolean _ok = (${cmp});
      long _ms = Math.max(1L, (System.nanoTime() - _t0) / 1_000_000L);
      System.out.println("\\n__CAPABL_CASE_${nonce}__" + ${idx} + "__" + (_ok ? 1 : 0) + "__" + _ms + "__" + __toJson(_actual));
    } catch (Throwable _err) {
      System.out.println("\\n__CAPABL_ERR_${nonce}__" + ${idx} + "__" + __escape(_err.toString()));
    }`;
    })
    .join("\n");

  return `import java.util.*;

${wrappedCode}

public class Main {
  static String __escape(String s) {
    if (s == null) return "null";
    StringBuilder sb = new StringBuilder("\\"");
    for (int i = 0; i < s.length(); i++) {
      char c = s.charAt(i);
      if (c == '\\\\') sb.append("\\\\\\\\");
      else if (c == '"') sb.append("\\\\\\"");
      else if (c == '\\n') sb.append("\\\\n");
      else if (c == '\\r') sb.append("\\\\r");
      else if (c == '\\t') sb.append("\\\\t");
      else sb.append(c);
    }
    sb.append("\\"");
    return sb.toString();
  }
  static String __toJson(Object v) {
    if (v == null) return "null";
    if (v instanceof Boolean || v instanceof Number) return String.valueOf(v);
    if (v instanceof String) return __escape((String) v);
    if (v instanceof long[]) return Arrays.toString((long[]) v).replace(" ", "");
    if (v instanceof int[]) return Arrays.toString((int[]) v).replace(" ", "");
    if (v instanceof double[]) return Arrays.toString((double[]) v).replace(" ", "");
    if (v instanceof boolean[]) return Arrays.toString((boolean[]) v).replace(" ", "");
    if (v instanceof Object[]) {
      Object[] arr = (Object[]) v;
      StringBuilder sb = new StringBuilder("[");
      for (int i = 0; i < arr.length; i++) {
        if (i > 0) sb.append(",");
        sb.append(__toJson(arr[i]));
      }
      sb.append("]");
      return sb.toString();
    }
    return __escape(String.valueOf(v));
  }
  public static void main(String[] args) {
    Solution _sol = new Solution();
${casesCode}
  }
}
`;
}

function buildGoFunctionHarness(
  code: string,
  testCases: SandboxTestCase[],
  sig: InferredFunctionSignature,
  nonce: string
): { solutionGo: string; runnerGo: string } {
  const cleanCode = /^\s*package\s+main\b/m.test(code)
    ? code
    : `package main\n\n${code}`;
  const goFn = toPascalCase(sig.camelName);
  const casesCode = testCases
    .map((tc, idx) => {
      const args = Array.isArray(tc.args) ? tc.args : [];
      const callArgs = sig.paramTypes
        .map((pt, i) => toGoLiteral(args[i], pt))
        .join(", ");
      const expLit = toGoLiteral(tc.expected, sig.returnType);
      const cmp =
        sig.returnType === "double"
          ? `math.Abs(actual - expected) <= 1e-6`
          : `reflect.DeepEqual(actual, expected)`;
      return `  {
    t0 := time.Now()
    actual := ${goFn}(${callArgs})
    expected := ${expLit}
    ok := ${cmp}
    ms := time.Since(t0).Milliseconds()
    if ms < 1 { ms = 1 }
    b, _ := json.Marshal(actual)
    okInt := 0
    if ok { okInt = 1 }
    fmt.Printf("\\n__CAPABL_CASE_${nonce}__%d__%d__%d__%s\\n", ${idx}, okInt, ms, string(b))
  }`;
    })
    .join("\n");

  const runnerGo = `package main

import (
\t"encoding/json"
\t"fmt"
\t"math"
\t"reflect"
\t"time"
)

var _ = math.Abs
var _ = reflect.DeepEqual

func main() {
${casesCode}
}
`;
  return { solutionGo: cleanCode, runnerGo };
}

function buildRustFunctionHarness(
  code: string,
  testCases: SandboxTestCase[],
  sig: InferredFunctionSignature,
  nonce: string
): string {
  const casesCode = testCases
    .map((tc, idx) => {
      const args = Array.isArray(tc.args) ? tc.args : [];
      const callArgs = sig.paramTypes
        .map((pt, i) => toRustLiteral(args[i], pt))
        .join(", ");
      const expLit = toRustLiteral(tc.expected, sig.returnType);
      const cmp =
        sig.returnType === "double"
          ? `(actual - expected).abs() <= 1e-6`
          : `actual == expected`;
      return `    {
        let t0 = std::time::Instant::now();
        let actual = ${sig.snakeName}(${callArgs});
        let expected = ${expLit};
        let ok = ${cmp};
        let ms = std::cmp::max(1, t0.elapsed().as_millis());
        println!("\\n__CAPABL_CASE_${nonce}__${idx}__{}__{}__{}", if ok { 1 } else { 0 }, ms, actual.__capabl_json());
    }`;
    })
    .join("\n");

  return `#![allow(dead_code, unused_imports, unused_variables, non_snake_case)]

${code}

trait __CapablJson {
    fn __capabl_json(&self) -> String;
}
impl __CapablJson for i64 {
    fn __capabl_json(&self) -> String { self.to_string() }
}
impl __CapablJson for f64 {
    fn __capabl_json(&self) -> String { format!("{}", self) }
}
impl __CapablJson for bool {
    fn __capabl_json(&self) -> String { if *self { "true".to_string() } else { "false".to_string() } }
}
impl __CapablJson for String {
    fn __capabl_json(&self) -> String {
        let mut out = String::from("\\"");
        for ch in self.chars() {
            match ch {
                '\\\\' => out.push_str("\\\\\\\\"),
                '"' => out.push_str("\\\\\\""),
                '\\n' => out.push_str("\\\\n"),
                '\\r' => out.push_str("\\\\r"),
                '\\t' => out.push_str("\\\\t"),
                _ => out.push(ch),
            }
        }
        out.push('"');
        out
    }
}
impl<T: __CapablJson> __CapablJson for Vec<T> {
    fn __capabl_json(&self) -> String {
        let parts: Vec<String> = self.iter().map(|x| x.__capabl_json()).collect();
        format!("[{}]", parts.join(","))
    }
}

fn main() {
${casesCode}
}
`;
}

function buildCFunctionHarness(
  code: string,
  testCases: SandboxTestCase[],
  sig: InferredFunctionSignature,
  nonce: string
): string {
  const casesCode = testCases
    .map((tc, idx) => {
      const args = Array.isArray(tc.args) ? tc.args : [];
      const decls: string[] = [];
      const callArgs: string[] = [];
      sig.paramTypes.forEach((pt, i) => {
        const rawArg = args[i];
        if (pt === "int") {
          decls.push(`    long long _a${i} = ${Math.trunc(Number(rawArg))}LL;`);
          callArgs.push(`_a${i}`);
        } else if (pt === "double") {
          decls.push(`    double _a${i} = ${Number(rawArg)};`);
          callArgs.push(`_a${i}`);
        } else if (pt === "bool") {
          decls.push(`    bool _a${i} = ${rawArg ? "true" : "false"};`);
          callArgs.push(`_a${i}`);
        } else if (pt === "string") {
          decls.push(`    const char* _a${i} = ${escapeCStr(String(rawArg ?? ""))};`);
          callArgs.push(`_a${i}`);
        } else if (pt === "int[]") {
          const arr = Array.isArray(rawArg) ? rawArg : [];
          if (arr.length === 0) {
            decls.push(`    const long long* _a${i} = NULL; int _a${i}_len = 0;`);
          } else {
            decls.push(
              `    long long _a${i}[] = {${arr.map((x) => `${Math.trunc(Number(x))}LL`).join(", ")}}; int _a${i}_len = ${arr.length};`
            );
          }
          callArgs.push(`_a${i}`, `_a${i}_len`);
        } else if (pt === "double[]") {
          const arr = Array.isArray(rawArg) ? rawArg : [];
          if (arr.length === 0) {
            decls.push(`    const double* _a${i} = NULL; int _a${i}_len = 0;`);
          } else {
            decls.push(
              `    double _a${i}[] = {${arr.map((x) => String(Number(x))).join(", ")}}; int _a${i}_len = ${arr.length};`
            );
          }
          callArgs.push(`_a${i}`, `_a${i}_len`);
        } else if (pt === "bool[]") {
          const arr = Array.isArray(rawArg) ? rawArg : [];
          if (arr.length === 0) {
            decls.push(`    const bool* _a${i} = NULL; int _a${i}_len = 0;`);
          } else {
            decls.push(
              `    bool _a${i}[] = {${arr.map((x) => (x ? "true" : "false")).join(", ")}}; int _a${i}_len = ${arr.length};`
            );
          }
          callArgs.push(`_a${i}`, `_a${i}_len`);
        } else if (pt === "string[]") {
          const arr = Array.isArray(rawArg) ? rawArg : [];
          if (arr.length === 0) {
            decls.push(`    const char* const* _a${i} = NULL; int _a${i}_len = 0;`);
          } else {
            decls.push(
              `    const char* _a${i}[] = {${arr.map((x) => escapeCStr(String(x ?? ""))).join(", ")}}; int _a${i}_len = ${arr.length};`
            );
          }
          callArgs.push(`_a${i}`, `_a${i}_len`);
        }
      });

      const callExpr = `${sig.snakeName}(${callArgs.join(", ")})`;
      let checkCode = "";
      if (sig.returnType === "int") {
        checkCode = `long long _act = ${callExpr}; long long _exp = ${Math.trunc(Number(tc.expected))}LL; int _ok = (_act == _exp);
    printf("\\n__CAPABL_CASE_${nonce}__%d__%d__1__%lld\\n", ${idx}, _ok, _act);`;
      } else if (sig.returnType === "double") {
        checkCode = `double _act = ${callExpr}; double _exp = ${Number(tc.expected)}; int _ok = (fabs(_act - _exp) <= 1e-6);
    printf("\\n__CAPABL_CASE_${nonce}__%d__%d__1__%.15g\\n", ${idx}, _ok, _act);`;
      } else if (sig.returnType === "bool") {
        checkCode = `bool _act = ${callExpr}; bool _exp = ${tc.expected ? "true" : "false"}; int _ok = (_act == _exp);
    printf("\\n__CAPABL_CASE_${nonce}__%d__%d__1__%s\\n", ${idx}, _ok, _act ? "true" : "false");`;
      } else if (sig.returnType === "string") {
        checkCode = `const char* _act = ${callExpr}; const char* _exp = ${escapeCStr(String(tc.expected ?? ""))};
    int _ok = (_act != NULL && strcmp(_act, _exp) == 0);
    printf("\\n__CAPABL_CASE_${nonce}__%d__%d__1__", ${idx}, _ok);
    __capabl_print_json_str(_act ? _act : "");
    printf("\\n");`;
      }

      return `  {\n${decls.join("\n")}\n    ${checkCode}\n  }`;
    })
    .join("\n");

  return `#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>
#include <string.h>
#include <math.h>

static void __capabl_print_json_str(const char* s) {
  putchar('"');
  for (size_t i = 0; s[i] != '\\0'; i++) {
    unsigned char c = (unsigned char)s[i];
    if (c == '\\\\') printf("\\\\\\\\");
    else if (c == '"') printf("\\\\\\"");
    else if (c == '\\n') printf("\\\\n");
    else if (c == '\\r') printf("\\\\r");
    else if (c == '\\t') printf("\\\\t");
    else putchar(c);
  }
  putchar('"');
}

${code}

int main(void) {
${casesCode}
  return 0;
}
`;
}

// ============================================================================
// Structured Operations Harness (For AssessmentChallenge Class/Function Seeds)
// ============================================================================

function formatCppArg(val: unknown): string {
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "number") return Number.isInteger(val) ? `${val}LL` : String(val);
  if (typeof val === "string") return `std::string(${JSON.stringify(val)})`;
  if (Array.isArray(val)) {
    if (val.length === 0) return "{}";
    if (Array.isArray(val[0])) {
      return `std::vector<std::vector<std::string>>{${val.map((row) => `{${(row as unknown[]).map((c) => formatCppArg(c)).join(", ")}}`).join(", ")}}`;
    }
    return `{${val.map((x) => formatCppArg(x)).join(", ")}}`;
  }
  return JSON.stringify(val);
}

function formatJavaArg(val: unknown): string {
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "number") return Number.isInteger(val) ? `${val}` : String(val);
  if (typeof val === "string") return JSON.stringify(val);
  if (Array.isArray(val)) {
    if (val.length === 0) return "new String[0][0]";
    if (Array.isArray(val[0])) {
      return `new String[][]{${val.map((row) => `new String[]{${(row as unknown[]).map((c) => formatJavaArg(c)).join(", ")}}`).join(", ")}}`;
    }
    return `new String[]{${val.map((x) => formatJavaArg(x)).join(", ")}}`;
  }
  return "null";
}

function formatGoArg(val: unknown): string {
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "number") return String(val);
  if (typeof val === "string") return JSON.stringify(val);
  if (Array.isArray(val)) {
    if (val.length === 0) return "[][2]string{}";
    if (Array.isArray(val[0])) {
      return `[][2]string{${val.map((row) => `{${(row as unknown[]).map((c) => formatGoArg(c)).join(", ")}}`).join(", ")}}`;
    }
    return `[]string{${val.map((x) => formatGoArg(x)).join(", ")}}`;
  }
  return "nil";
}

function formatRustArg(val: unknown): string {
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "number") return Number.isInteger(val) ? `${val}` : Number.isInteger(val * 1) ? `${val}.0` : String(val);
  if (typeof val === "string") return `${JSON.stringify(val)}.to_string()`;
  if (Array.isArray(val)) {
    if (val.length === 0) return "vec![]";
    if (Array.isArray(val[0])) {
      return `vec![${val.map((row) => `vec![${(row as unknown[]).map((c) => formatRustArg(c)).join(", ")}]`).join(", ")}]`;
    }
    return `vec![${val.map((x) => formatRustArg(x)).join(", ")}]`;
  }
  return "Default::default()";
}

function buildOperationsPythonDriver(
  code: string,
  testCases: SandboxTestCase[],
  nonce: string
): string {
  const serialized = JSON.stringify(testCases);
  return `import io, json, sys, time
for mod in ("socket", "http", "urllib", "subprocess"):
    sys.modules[mod] = None

${code}

def __to_snake(name):
    out = []
    for i, ch in enumerate(name):
        if ch.isupper() and i > 0:
            out.append("_")
        out.append(ch.lower())
    return "".join(out)

__cases = json.loads(${JSON.stringify(serialized)})
__results = []
for __tc in __cases:
    __t0 = time.time()
    try:
        __ops = __tc.get("operations") or []
        __cls_name = __tc.get("className")
        __fn_name = __tc.get("fnName")
        if __ops:
            __inst = None
            __actual = []
            for __step in __ops:
                __op = __step.get("op")
                if __op == "init":
                    __cls = globals().get(__cls_name)
                    if __cls is None:
                        raise RuntimeError(f"Class {__cls_name} is not defined.")
                    __inst = __cls(*(__step.get("args") or []))
                elif __op == "fn":
                    __target_fn_name = __step.get("fnName") or __fn_name or ""
                    __fn = globals().get(__to_snake(__target_fn_name)) or globals().get(__target_fn_name)
                    if not callable(__fn):
                        raise RuntimeError(f"Function {__target_fn_name} is not defined.")
                    __val = __fn(*(__step.get("args") or []))
                    if __step.get("expectReturn", True):
                        __actual.append(__val)
                else:
                    __m = __step.get("method", "")
                    __fn = getattr(__inst, __to_snake(__m), None) or getattr(__inst, __m, None)
                    if not callable(__fn):
                        raise RuntimeError(f"Method {__m} is not defined.")
                    __val = __fn(*(__step.get("args") or []))
                    if __step.get("expectReturn", True):
                        __actual.append(__val)
            __final = __actual if isinstance(__tc.get("expected"), list) else (__actual[0] if len(__actual) == 1 else __actual)
        elif __fn_name:
            __fn = globals().get(__to_snake(__fn_name)) or globals().get(__fn_name)
            if not callable(__fn):
                raise RuntimeError(f"Function {__fn_name} is not defined.")
            __final = __fn(*(__tc.get("args") or []))
        else:
            raise RuntimeError("No structured Python test descriptor for this case.")
        __exp = __tc.get("expected")
        __passed = json.dumps(__final) == json.dumps(__exp)
        __results.append({
            "id": __tc["id"],
            "name": __tc["name"],
            "passed": __passed,
            "actual": json.dumps(__final),
            "expected": json.dumps(__exp),
            "durationMs": max(1, int((time.time() - __t0) * 1000)),
        })
    except Exception as __exc:
        __results.append({
            "id": __tc["id"],
            "name": __tc["name"],
            "passed": False,
            "expected": json.dumps(__tc.get("expected")),
            "error": str(__exc)[:500],
            "durationMs": max(1, int((time.time() - __t0) * 1000)),
        })

print("\\n__CAPABL_RES_${nonce}__" + json.dumps({"results": __results}))
`;
}

function buildOperationsCppDriver(
  code: string,
  testCases: SandboxTestCase[],
  nonce: string
): string | null {
  const firstOp = testCases.find((tc) => tc.operations?.length);
  if (!firstOp) return null;
  const className = firstOp.className;

  const casesCode = testCases
    .map((tc, idx) => {
      const ops = tc.operations || [];
      const steps: string[] = [];
      const objVar = "_obj";
      const retVars: string[] = [];
      let retIdx = 0;

      for (const step of ops) {
        const args = step.args || [];
        if (step.op === "init" && className) {
          steps.push(`    ${className} ${objVar}(${args.map(formatCppArg).join(", ")});`);
        } else if (step.op === "fn") {
          const fnName = step.fnName || "";
          const rv = `_r${retIdx++}`;
          retVars.push(rv);
          steps.push(`    auto ${rv} = ${fnName}(${args.map(formatCppArg).join(", ")});`);
        } else {
          const method = step.method || "";
          const argStr = args.map(formatCppArg).join(", ");
          if (step.expectReturn === false) {
            steps.push(`    ${objVar}.${method}(${argStr});`);
          } else {
            const rv = `_r${retIdx++}`;
            retVars.push(rv);
            steps.push(`    auto ${rv} = ${objVar}.${method}(${argStr});`);
          }
        }
      }

      const expectedArr = Array.isArray(tc.expected) ? tc.expected : [tc.expected];
      const checks = retVars
        .map((rv, i) => `(${rv} == ${typeof expectedArr[i] === "boolean" ? (expectedArr[i] ? "true" : "false") : String(expectedArr[i])})`)
        .join(" && ");
      const actualJson =
        Array.isArray(tc.expected)
          ? `"[" + ${retVars.map((rv) => `__capabl_val_str(${rv})`).join(' + "," + ')} + "]"`
          : `__capabl_val_str(${retVars[0]})`;

      return `  {
    auto _t0 = std::chrono::steady_clock::now();
${steps.join("\n")}
    bool _ok = (${checks || "true"});
    std::string _act = ${actualJson};
    auto _ms = std::max<long long>(1, std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now() - _t0).count());
    std::cout << "\\n__CAPABL_CASE_${nonce}__" << ${idx} << "__" << (_ok ? 1 : 0) << "__" << _ms << "__" << _act << "\\n";
  }`;
    })
    .join("\n");

  return `#include <iostream>
#include <vector>
#include <string>
#include <unordered_map>
#include <map>
#include <list>
#include <deque>
#include <stack>
#include <queue>
#include <algorithm>
#include <chrono>
using namespace std;

${code}

static std::string __capabl_val_str(bool b) { return b ? "true" : "false"; }
static std::string __capabl_val_str(int v) { return std::to_string(v); }
static std::string __capabl_val_str(long long v) { return std::to_string(v); }

int main() {
${casesCode}
  return 0;
}
`;
}

function buildOperationsJavaDriver(
  code: string,
  testCases: SandboxTestCase[],
  nonce: string
): string | null {
  const firstOp = testCases.find((tc) => tc.operations?.length);
  if (!firstOp) return null;
  const className = firstOp.className;
  const sanitized = code.replace(/\bpublic\s+class\s+/g, "class ");
  const hasSolutionClass = /\bclass\s+Solution\b/.test(sanitized);
  const wrappedCode =
    className || hasSolutionClass ? sanitized : `class Solution {\n${sanitized}\n}`;

  const casesCode = testCases
    .map((tc, idx) => {
      const ops = tc.operations || [];
      const steps: string[] = [];
      const retVars: string[] = [];
      let retIdx = 0;

      if (!className) {
        steps.push(`      Solution _sol = new Solution();`);
      }

      for (const step of ops) {
        const args = step.args || [];
        if (step.op === "init" && className) {
          steps.push(`      ${className} _obj = new ${className}(${args.map(formatJavaArg).join(", ")});`);
        } else if (step.op === "fn") {
          const fnName = step.fnName || "";
          const rv = `_r${retIdx++}`;
          retVars.push(rv);
          steps.push(`      Object ${rv} = _sol.${fnName}(${args.map(formatJavaArg).join(", ")});`);
        } else {
          const method = step.method || "";
          const argStr = args.map(formatJavaArg).join(", ");
          if (step.expectReturn === false) {
            steps.push(`      _obj.${method}(${argStr});`);
          } else {
            const rv = `_r${retIdx++}`;
            retVars.push(rv);
            steps.push(`      Object ${rv} = _obj.${method}(${argStr});`);
          }
        }
      }

      const expectedArr = Array.isArray(tc.expected) ? tc.expected : [tc.expected];
      const checks = retVars
        .map((rv, i) => {
          const exp = expectedArr[i];
          if (typeof exp === "boolean") return `Objects.equals(${rv}, ${exp})`;
          return `((${rv} instanceof Number) && ((Number)${rv}).longValue() == ${Math.trunc(Number(exp))}L)`;
        })
        .join(" && ");

      const actualExpr = Array.isArray(tc.expected)
        ? `"[" + ${retVars.map((rv) => `String.valueOf(${rv})`).join(' + "," + ')} + "]"`
        : `String.valueOf(${retVars[0]})`;

      return `    {
      long _t0 = System.nanoTime();
${steps.join("\n")}
      boolean _ok = (${checks || "true"});
      long _ms = Math.max(1L, (System.nanoTime() - _t0) / 1_000_000L);
      System.out.println("\\n__CAPABL_CASE_${nonce}__" + ${idx} + "__" + (_ok ? 1 : 0) + "__" + _ms + "__" + (${actualExpr}));
    }`;
    })
    .join("\n");

  return `import java.util.*;

${wrappedCode}

public class Main {
  public static void main(String[] args) {
${casesCode}
  }
}
`;
}

function buildOperationsGoDriver(
  code: string,
  testCases: SandboxTestCase[],
  nonce: string
): { solutionGo: string; runnerGo: string } | null {
  const firstOp = testCases.find((tc) => tc.operations?.length);
  if (!firstOp) return null;
  const className = firstOp.className;
  const cleanCode = /^\s*package\s+main\b/m.test(code)
    ? code
    : `package main\n\n${code}`;

  const casesCode = testCases
    .map((tc, idx) => {
      const ops = tc.operations || [];
      const steps: string[] = [];
      const retVars: string[] = [];
      let retIdx = 0;

      for (const step of ops) {
        const args = step.args || [];
        if (step.op === "init" && className) {
          steps.push(`    obj := New${className}(${args.map(formatGoArg).join(", ")})`);
        } else if (step.op === "fn") {
          const fnName = toPascalCase(step.fnName || "");
          const rv = `r${retIdx++}`;
          retVars.push(rv);
          steps.push(`    ${rv} := ${fnName}(${args.map(formatGoArg).join(", ")})`);
        } else {
          const method = toPascalCase(step.method || "");
          const argStr = args.map(formatGoArg).join(", ");
          if (step.expectReturn === false) {
            steps.push(`    obj.${method}(${argStr})`);
          } else {
            const rv = `r${retIdx++}`;
            retVars.push(rv);
            steps.push(`    ${rv} := obj.${method}(${argStr})`);
          }
        }
      }

      const expectedArr = Array.isArray(tc.expected) ? tc.expected : [tc.expected];
      const checks = retVars
        .map((rv, i) => `(${rv} == ${JSON.stringify(expectedArr[i])})`)
        .join(" && ");
      const actualSlice = `[]any{${retVars.join(", ")}}`;

      return `  {
    t0 := time.Now()
${steps.join("\n")}
    ok := (${checks || "true"})
    ms := time.Since(t0).Milliseconds()
    if ms < 1 { ms = 1 }
    ${Array.isArray(tc.expected) ? `b, _ := json.Marshal(${actualSlice})` : `b, _ := json.Marshal(${retVars[0]})`}
    okInt := 0
    if ok { okInt = 1 }
    fmt.Printf("\\n__CAPABL_CASE_${nonce}__%d__%d__%d__%s\\n", ${idx}, okInt, ms, string(b))
  }`;
    })
    .join("\n");

  const runnerGo = `package main

import (
\t"encoding/json"
\t"fmt"
\t"time"
)

func main() {
${casesCode}
}
`;
  return { solutionGo: cleanCode, runnerGo };
}

function buildOperationsRustDriver(
  code: string,
  testCases: SandboxTestCase[],
  nonce: string
): string | null {
  const firstOp = testCases.find((tc) => tc.operations?.length);
  if (!firstOp) return null;
  const className = firstOp.className;

  const casesCode = testCases
    .map((tc, idx) => {
      const ops = tc.operations || [];
      const steps: string[] = [];
      const retVars: string[] = [];
      let retIdx = 0;

      for (const step of ops) {
        const args = step.args || [];
        if (step.op === "init" && className) {
          steps.push(`        let mut obj = ${className}::new(${args.map(formatRustArg).join(", ")});`);
        } else if (step.op === "fn") {
          const fnName = toSnakeCase(step.fnName || "");
          const rv = `r${retIdx++}`;
          retVars.push(rv);
          steps.push(`        let ${rv} = ${fnName}(${args.map(formatRustArg).join(", ")});`);
        } else {
          const method = toSnakeCase(step.method || "");
          const argStr = args.map(formatRustArg).join(", ");
          if (step.expectReturn === false) {
            steps.push(`        obj.${method}(${argStr});`);
          } else {
            const rv = `r${retIdx++}`;
            retVars.push(rv);
            steps.push(`        let ${rv} = obj.${method}(${argStr});`);
          }
        }
      }

      const expectedArr = Array.isArray(tc.expected) ? tc.expected : [tc.expected];
      const checks = retVars
        .map((rv, i) => `(${rv} == ${JSON.stringify(expectedArr[i])})`)
        .join(" && ");
      const actualFmt = Array.isArray(tc.expected)
        ? `format!("[{}]", vec![${retVars.map((rv) => `format!("{}", ${rv})`).join(", ")}].join(","))`
        : `format!("{}", ${retVars[0]})`;

      return `    {
        let t0 = std::time::Instant::now();
${steps.join("\n")}
        let ok = (${checks || "true"});
        let ms = std::cmp::max(1, t0.elapsed().as_millis());
        println!("\\n__CAPABL_CASE_${nonce}__${idx}__{}__{}__{}", if ok { 1 } else { 0 }, ms, ${actualFmt});
    }`;
    })
    .join("\n");

  return `#![allow(dead_code, unused_imports, unused_variables, non_snake_case)]

${code}

fn main() {
${casesCode}
}
`;
}

function buildOperationsCDriver(
  code: string,
  testCases: SandboxTestCase[],
  nonce: string
): string | null {
  const firstOp = testCases.find((tc) => tc.operations?.length);
  if (!firstOp) return null;
  const className = firstOp.className;
  const prefix = className ? toSnakeCase(className) : "";

  const casesCode = testCases
    .map((tc, idx) => {
      const ops = tc.operations || [];
      const steps: string[] = [];
      const retVars: string[] = [];
      let retIdx = 0;

      for (let sIdx = 0; sIdx < ops.length; sIdx++) {
        const step = ops[sIdx];
        const args = step.args || [];
        if (step.op === "init" && className) {
          steps.push(`    ${className}* obj = ${prefix}_create(${args.map((a) => JSON.stringify(a)).join(", ")});`);
        } else if (step.op === "fn") {
          const fnName = toSnakeCase(step.fnName || "");
          const rv = `_r${retIdx++}`;
          retVars.push(rv);
          if (args.length === 1 && Array.isArray(args[0])) {
            const edges = args[0] as Array<[string, string]>;
            if (edges.length === 0) {
              steps.push(`    bool ${rv} = ${fnName}(NULL, NULL, 0);`);
            } else {
              const fromArr = edges.map((e) => JSON.stringify(String(e[0] ?? ""))).join(", ");
              const toArr = edges.map((e) => JSON.stringify(String(e[1] ?? ""))).join(", ");
              steps.push(`    const char* _from_${sIdx}[] = {${fromArr}};`);
              steps.push(`    const char* _to_${sIdx}[] = {${toArr}};`);
              steps.push(`    bool ${rv} = ${fnName}(_from_${sIdx}, _to_${sIdx}, ${edges.length});`);
            }
          } else {
            steps.push(`    bool ${rv} = ${fnName}(${args.map((a) => JSON.stringify(a)).join(", ")});`);
          }
        } else {
          const method = toSnakeCase(step.method || "");
          const argStr = ["obj", ...args.map((a) => JSON.stringify(a))].join(", ");
          if (step.expectReturn === false) {
            steps.push(`    ${prefix}_${method}(${argStr});`);
          } else {
            const rv = `_r${retIdx++}`;
            retVars.push(rv);
            const cRetType = typeof (Array.isArray(tc.expected) ? tc.expected[retVars.length - 1] : tc.expected) === "boolean"
              ? "bool"
              : "long long";
            steps.push(`    ${cRetType} ${rv} = ${prefix}_${method}(${argStr});`);
          }
        }
      }
      if (className) {
        steps.push(`    ${prefix}_free(obj);`);
      }

      const expectedArr = Array.isArray(tc.expected) ? tc.expected : [tc.expected];
      const checks = retVars
        .map((rv, i) => `(${rv} == ${typeof expectedArr[i] === "boolean" ? (expectedArr[i] ? "true" : "false") : String(expectedArr[i])})`)
        .join(" && ");

      const printActual = Array.isArray(tc.expected)
        ? `printf("["); ${retVars
            .map((rv, i) => {
              const sep = i > 0 ? 'printf(","); ' : "";
              return typeof expectedArr[i] === "boolean"
                ? `${sep}printf("%s", ${rv} ? "true" : "false");`
                : `${sep}printf("%lld", (long long)${rv});`;
            })
            .join(" ")} printf("]\\n");`
        : typeof tc.expected === "boolean"
          ? `printf("%s\\n", ${retVars[0]} ? "true" : "false");`
          : `printf("%lld\\n", (long long)${retVars[0]});`;

      return `  {
${steps.join("\n")}
    int _ok = (${checks || "1"});
    printf("\\n__CAPABL_CASE_${nonce}__%d__%d__1__", ${idx}, _ok);
    ${printActual}
  }`;
    })
    .join("\n");

  return `#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>
#include <string.h>

${code}

int main(void) {
${casesCode}
  return 0;
}
`;
}

// ============================================================================
// JS / TS / Python Harnesses
// ============================================================================

export function buildNodeHarness(
  code: string,
  testCases: SandboxTestCase[],
  marker = "__CAPABL_SANDBOX_RESULT__"
): string {
  const serializedCases = JSON.stringify(
    testCases.map((tc) => ({
      id: tc.id,
      name: tc.name,
      kind:
        tc.kind ||
        (tc.operations?.length
          ? "operations"
          : tc.fnName
            ? "function"
            : tc.stdin !== undefined
              ? "stdio"
              : "expression"),
      expression: tc.expression,
      expected: tc.expected,
      stdin: tc.stdin ?? "",
      expectedStdout: tc.expectedStdout ?? "",
      fnName: tc.fnName ?? "",
      args: Array.isArray(tc.args) ? tc.args : [],
    }))
  );

  const uniqueFnIdentifiers = Array.from(
    new Set(
      testCases
        .flatMap((tc) => {
          if (!tc.fnName) return [];
          const camel = toCamelCase(tc.fnName);
          return [tc.fnName, camel];
        })
        .filter((ident) => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(ident))
    )
  );

  const staticFnTable = uniqueFnIdentifiers
    .map(
      (ident) =>
        `  ...(typeof ${ident} === "function" ? { ${JSON.stringify(ident)}: ${ident} } : {}),`
    )
    .join("\n");

  const caseSwitchBranches = testCases
    .map((tc) => {
      const mode =
        tc.kind ||
        (tc.fnName
          ? "function"
          : tc.stdin !== undefined
            ? "stdio"
            : "expression");
      if (mode === "stdio") {
        return `      case ${JSON.stringify(tc.id)}: {
        __CAPABL_ACTIVE_STDIN = tc.stdin || "";
        __CAPABL_CASE_STDOUT.length = 0;
        let retVal;
        if (typeof solve === "function") {
          retVal = solve(__CAPABL_ACTIVE_STDIN);
        } else {
          throw new Error("Define function solve(input) returning output (or logging via console.log).");
        }
        const combined = retVal !== undefined && retVal !== null
          ? String(retVal)
          : __CAPABL_CASE_STDOUT.join("\\n");
        actual = __capablNormalizeStdout(combined);
        expectedFormatted = __capablNormalizeStdout(tc.expectedStdout || "");
        passed = actual === expectedFormatted;
        break;
      }`;
      }
      if (mode === "function" && tc.fnName) {
        const camel = toCamelCase(tc.fnName);
        return `      case ${JSON.stringify(tc.id)}: {
        const targetFn = __CAPABL_FN_MAP[${JSON.stringify(tc.fnName)}] || __CAPABL_FN_MAP[${JSON.stringify(camel)}];
        if (typeof targetFn !== "function") {
          throw new Error("Expected function " + ${JSON.stringify(tc.fnName)} + " is not defined.");
        }
        const rawActual = targetFn(...(Array.isArray(tc.args) ? tc.args : []));
        passed = __capablDeepEqual(rawActual, tc.expected);
        actual = JSON.stringify(rawActual);
        expectedFormatted = JSON.stringify(tc.expected);
        break;
      }`;
      }
      return `      case ${JSON.stringify(tc.id)}: {
        const rawActual = (() => { ${tc.expression || "return undefined;"} })();
        passed = __capablDeepEqual(rawActual, tc.expected);
        actual = JSON.stringify(rawActual);
        expectedFormatted = JSON.stringify(tc.expected);
        break;
      }`;
    })
    .join("\n");

  return `
"use strict";
const exports = {};
const module = { exports };
let __CAPABL_ACTIVE_STDIN = "";
const __CAPABL_CASE_STDOUT = [];
const __CAPABL_BLOCKED_NET = new Set([
  "net", "node:net",
  "http", "node:http",
  "https", "node:https",
  "http2", "node:http2",
  "tls", "node:tls",
  "dns", "node:dns",
  "dgram", "node:dgram",
  "inspector", "node:inspector"
]);
try {
  const __Module = require("node:module");
  const __origLoad = __Module._load;
  __Module._load = function(request, parent, isMain) {
    if (__CAPABL_BLOCKED_NET.has(String(request))) {
      const err = new Error("Outbound networking is disabled inside Capabl sandbox.");
      err.code = "ERR_NETWORK_DISABLED";
      throw err;
    }
    if (request === "fs" || request === "node:fs") {
      const fsMod = __origLoad.call(this, request, parent, isMain);
      return new Proxy(fsMod, {
        get(target, prop) {
          if (prop === "readFileSync") {
            return function(pathOrFd, ...rest) {
              if (pathOrFd === 0 || pathOrFd === "/dev/stdin") {
                return __CAPABL_ACTIVE_STDIN;
              }
              return target.readFileSync(pathOrFd, ...rest);
            };
          }
          return target[prop];
        }
      });
    }
    return __origLoad.call(this, request, parent, isMain);
  };
} catch {}
function readInput() {
  return __CAPABL_ACTIVE_STDIN;
}
const __CAPABL_LOG = [];
console.log = (...args) => {
  const line = args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ");
  __CAPABL_CASE_STDOUT.push(line);
  if (__CAPABL_LOG.length < 30) {
    __CAPABL_LOG.push(line);
  }
};
try {
  Object.defineProperty(globalThis, "fetch", { value: undefined, configurable: false, writable: false });
} catch {}
try {
  Object.defineProperty(globalThis, "WebSocket", { value: undefined, configurable: false, writable: false });
} catch {}

// === Candidate Submission ===
${code}
// === End Candidate Submission ===

const __CAPABL_FN_MAP = {
${staticFnTable}
  ...(typeof exports === "object" && exports ? exports : {}),
};
const __CAPABL_CASES = ${serializedCases};
const __CAPABL_RESULTS = [];

function __capablDeepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function __capablNormalizeStdout(raw) {
  return String(raw || "")
    .replace(/\\r\\n/g, "\\n")
    .split("\\n")
    .map((line) => line.trimEnd())
    .join("\\n")
    .trim();
}

for (const tc of __CAPABL_CASES) {
  const t0 = Date.now();
  try {
    let actual = "";
    let expectedFormatted = "";
    let passed = false;
    switch (tc.id) {
${caseSwitchBranches}
      default:
        throw new Error("Unknown test case id");
    }
    __CAPABL_RESULTS.push({
      id: tc.id,
      name: tc.name,
      passed,
      actual,
      expected: expectedFormatted,
      durationMs: Math.max(1, Date.now() - t0),
    });
  } catch (err) {
    __CAPABL_RESULTS.push({
      id: tc.id,
      name: tc.name,
      passed: false,
      expected:
        tc.kind === "stdio"
          ? __capablNormalizeStdout(tc.expectedStdout || "")
          : JSON.stringify(tc.expected),
      error: err && err.message ? String(err.message) : String(err),
      durationMs: Math.max(1, Date.now() - t0),
    });
  }
}

const __memKb = Math.round(process.memoryUsage().rss / 1024);
process.stdout.write(${JSON.stringify(marker)} + JSON.stringify({ results: __CAPABL_RESULTS, logs: __CAPABL_LOG, memoryKb: __memKb }));
`;
}

function buildPythonFunctionStdioDriver(
  code: string,
  testCases: SandboxTestCase[],
  nonce: string
): string {
  const serialized = JSON.stringify(testCases);
  return `import io, json, resource, sys, time
for mod in ("socket", "http", "urllib", "subprocess"):
    sys.modules[mod] = None

def __norm_out(s):
    return "\\n".join(line.rstrip() for line in str(s or "").replace("\\r\\n", "\\n").splitlines()).strip()

def __to_snake(name):
    out = []
    for i, ch in enumerate(name):
        if ch.isupper() and i > 0:
            out.append("_")
        out.append(ch.lower())
    return "".join(out)

__cases = json.loads(${JSON.stringify(serialized)})
__user_code = ${JSON.stringify(code)}
__results = []
__captured_logs = []

# Pre-compile candidate syntax cleanly so SyntaxError is caught clearly
__compiled = compile(__user_code, "submission.py", "exec")

# Check whether candidate uses solve() or pure top-level stdin/input()
__probe_ns = {"__name__": "__capabl_probe__"}
__has_stdio_only = all((tc.get("kind") == "stdio" or ("stdin" in tc and not tc.get("fnName"))) for tc in __cases)

if not __has_stdio_only:
    __ns = {"__name__": "__main__"}
    __buf_out = io.StringIO()
    __old_out = sys.stdout
    sys.stdout = __buf_out
    try:
        exec(__compiled, __ns)
    finally:
        sys.stdout = __old_out
    if __buf_out.getvalue():
        __captured_logs.append(__buf_out.getvalue()[:2000])

    for __tc in __cases:
        __t0 = time.time()
        try:
            __fn_name = __tc.get("fnName") or ""
            __fn = __ns.get(__fn_name) or __ns.get(__to_snake(__fn_name))
            if not callable(__fn):
                raise RuntimeError(f"Expected function {__fn_name} is not defined.")
            __actual = __fn(*(__tc.get("args") or []))
            __exp = __tc.get("expected")
            __passed = json.dumps(__actual) == json.dumps(__exp)
            __results.append({
                "id": __tc["id"],
                "name": __tc["name"],
                "passed": __passed,
                "actual": json.dumps(__actual),
                "expected": json.dumps(__exp),
                "durationMs": max(1, int((time.time() - __t0) * 1000)),
            })
        except Exception as __exc:
            __results.append({
                "id": __tc["id"],
                "name": __tc["name"],
                "passed": False,
                "expected": json.dumps(__tc.get("expected")),
                "error": str(__exc)[:500],
                "durationMs": max(1, int((time.time() - __t0) * 1000)),
            })
else:
    for __tc in __cases:
        __t0 = time.time()
        __stdin_val = __tc.get("stdin") or ""
        __old_in, __old_out = sys.stdin, sys.stdout
        __buf_out = io.StringIO()
        sys.stdin = io.StringIO(__stdin_val)
        sys.stdout = __buf_out
        __ns = {"__name__": "__main__"}
        try:
            exec(__compiled, __ns)
            __solve_fn = __ns.get("solve")
            if callable(__solve_fn) and not __buf_out.getvalue().strip():
                try:
                    __ret = __solve_fn(__stdin_val)
                except TypeError:
                    __ret = __solve_fn()
                if __ret is not None and not __buf_out.getvalue().strip():
                    __buf_out.write(str(__ret))
        except Exception as __exc:
            sys.stdin, sys.stdout = __old_in, __old_out
            __results.append({
                "id": __tc["id"],
                "name": __tc["name"],
                "passed": False,
                "expected": __norm_out(__tc.get("expectedStdout") or ""),
                "error": str(__exc)[:500],
                "durationMs": max(1, int((time.time() - __t0) * 1000)),
            })
            continue
        finally:
            sys.stdin, sys.stdout = __old_in, __old_out

        __raw_out = __buf_out.getvalue()
        if __raw_out and len(__captured_logs) < 10:
            __captured_logs.append(__raw_out[:1000])
        __actual = __norm_out(__raw_out)
        __expected = __norm_out(__tc.get("expectedStdout") or "")
        __results.append({
            "id": __tc["id"],
            "name": __tc["name"],
            "passed": __actual == __expected,
            "actual": __actual,
            "expected": __expected,
            "durationMs": max(1, int((time.time() - __t0) * 1000)),
        })

__ru = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
__mem_kb = int(__ru / 1024) if sys.platform == "darwin" else int(__ru)
print("\\n__CAPABL_RES_${nonce}__" + json.dumps({"results": __results, "logs": __captured_logs, "memoryKb": __mem_kb}))
`;
}

// ============================================================================
// Unified Isolated Job Executor (Used by Local Dev & Docker Sandbox Server)
// ============================================================================

function parseCaseMarkerOutput(
  stdoutRaw: string,
  testCases: SandboxTestCase[],
  nonce: string
): { results: SandboxTestCaseResult[]; cleanStdout: string } {
  const prefix = `__CAPABL_CASE_${nonce}__`;
  const errPrefix = `__CAPABL_ERR_${nonce}__`;
  const byIndex = new Map<number, SandboxTestCaseResult>();
  const cleanLines: string[] = [];

  for (const line of stdoutRaw.split(/\r?\n/)) {
    if (line.startsWith(prefix)) {
      const rest = line.slice(prefix.length);
      const parts = rest.split("__");
      if (parts.length >= 4) {
        const idx = Number(parts[0]);
        const ok = parts[1] === "1";
        const ms = Number(parts[2]) || 1;
        const actual = parts.slice(3).join("__");
        const tc = testCases[idx];
        if (tc) {
          byIndex.set(idx, {
            id: tc.id,
            name: tc.name,
            passed: ok,
            actual,
            expected: JSON.stringify(tc.expected),
            durationMs: Math.max(1, ms),
          });
        }
      }
      continue;
    }
    if (line.startsWith(errPrefix)) {
      const rest = line.slice(errPrefix.length);
      const sep = rest.indexOf("__");
      if (sep !== -1) {
        const idx = Number(rest.slice(0, sep));
        const errMsg = rest.slice(sep + 2);
        const tc = testCases[idx];
        if (tc) {
          byIndex.set(idx, {
            id: tc.id,
            name: tc.name,
            passed: false,
            expected: JSON.stringify(tc.expected),
            error: errMsg.slice(0, 500),
            durationMs: 1,
          });
        }
      }
      continue;
    }
    cleanLines.push(line);
  }

  const results = testCases.map(
    (tc, idx) =>
      byIndex.get(idx) ?? {
        id: tc.id,
        name: tc.name,
        passed: false,
        expected: JSON.stringify(tc.expected),
        error: "Test case did not produce a result.",
        durationMs: 1,
      }
  );

  return {
    results,
    cleanStdout: cleanLines.join("\n").trim().slice(0, 4000),
  };
}

export async function executeIsolatedMultiLanguageJob(params: {
  language: ArenaLanguage;
  code: string;
  testCases: SandboxTestCase[];
  mode: "remote-sandbox" | "local-dev-sandbox" | "node-permission-sandbox";
  runtimeVersion?: string;
}): Promise<SandboxExecutionResponse> {
  const { language, code, testCases, mode, runtimeVersion } = params;
  const cfg = SERVER_LANGUAGE_CONFIGS[language];
  const meta = ARENA_LANGUAGE_UI_META[language];
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "capabl-job-"));
  const nonce = crypto.randomBytes(6).toString("hex");
  const totalStart = Date.now();

  try {
    // 1. JavaScript & TypeScript (TypeScript compiles with tsc -> JS, then runs under Node --permission)
    if (language === "javascript" || language === "typescript") {
      let runnableJsCode = code;
      if (language === "typescript") {
        const tscBin = path.join(process.cwd(), "node_modules", ".bin", "tsc");
        if (!fs.existsSync(tscBin)) {
          return {
            status: "sandbox_unavailable",
            verdict: "Internal Execution Error",
            mode: "unavailable",
            language,
            passedCount: 0,
            totalCount: testCases.length,
            results: [],
            stdout: "",
            stderr: "TypeScript compiler (tsc) is not installed in this environment.",
            durationMs: Date.now() - totalStart,
            error: "TypeScript compiler unavailable.",
          };
        }

        const tsFile = path.join(workDir, "submission.ts");
        fs.writeFileSync(tsFile, code, "utf8");
        const compileRes = runProcess({
          bin: tscBin,
          args: [
            "--target",
            "ES2022",
            "--module",
            "CommonJS",
            "--lib",
            "ES2022",
            "--skipLibCheck",
            "--noResolve",
            "--outDir",
            workDir,
            tsFile,
          ],
          cwd: workDir,
          timeoutMs: cfg.compileTimeoutMs,
        });

        const compiledJsPath = path.join(workDir, "submission.js");
        if (compileRes.status !== 0 || !fs.existsSync(compiledJsPath)) {
          const compErr = sanitizePathsInOutput(
            `${compileRes.stdout || ""}\n${compileRes.stderr || ""}`.trim() ||
              "TypeScript compilation failed.",
            workDir
          );
          return {
            status: "error",
            verdict: "Compilation Error",
            mode,
            language,
            runtimeVersion,
            passedCount: 0,
            totalCount: testCases.length,
            results: testCases.map((tc) => ({
              id: tc.id,
              name: tc.name,
              passed: false,
              error: "TypeScript compilation failed",
              durationMs: 1,
            })),
            stdout: "",
            stderr: compErr,
            compileError: compErr,
            durationMs: Date.now() - totalStart,
            error: compErr,
          };
        }
        runnableJsCode = fs.readFileSync(compiledJsPath, "utf8");
      }

      const marker = `__CAPABL_RES_${nonce}__`;
      const harness = buildNodeHarness(runnableJsCode, testCases, marker);
      const tExec = Date.now();
      const child = runProcess({
        bin: process.execPath,
        args: [
          "--permission",
          "--disallow-code-generation-from-strings",
          "--max-old-space-size=64",
          "--input-type=commonjs",
          "-",
        ],
        cwd: workDir,
        input: harness,
        timeoutMs: cfg.execTimeoutMs,
      });
      const durationMs = Math.max(1, Date.now() - tExec);

      if ((child.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT") {
        return {
          status: "timeout",
          verdict: "Time Limit Exceeded",
          mode,
          language,
          runtimeVersion,
          passedCount: 0,
          totalCount: testCases.length,
          results: testCases.map((tc) => ({
            id: tc.id,
            name: tc.name,
            passed: false,
            error: `Execution timed out (${cfg.execTimeoutMs}ms cap)`,
            durationMs,
          })),
          stdout: "",
          stderr: `Process killed due to CPU timeout limit (${cfg.execTimeoutMs}ms).`,
          durationMs,
          error: `Execution timed out after ${cfg.execTimeoutMs}ms.`,
        };
      }

      const stdoutRaw = String(child.stdout || "");
      const stderrRaw = sanitizePathsInOutput(String(child.stderr || ""), workDir);
      const markerIdx = stdoutRaw.indexOf(marker);

      if (detectMemoryLimitError(stderrRaw, child.status, child.signal)) {
        return {
          status: "error",
          verdict: "Memory Limit Exceeded",
          mode,
          language,
          runtimeVersion,
          passedCount: 0,
          totalCount: testCases.length,
          results: testCases.map((tc) => ({
            id: tc.id,
            name: tc.name,
            passed: false,
            error: "Memory limit exceeded",
            durationMs,
          })),
          stdout: stdoutRaw.slice(0, 1000),
          stderr: stderrRaw,
          runtimeError: stderrRaw,
          durationMs,
          error: "Memory limit exceeded.",
        };
      }

      if (markerIdx === -1) {
        return {
          status: "error",
          verdict: "Runtime Error",
          mode,
          language,
          runtimeVersion,
          passedCount: 0,
          totalCount: testCases.length,
          results: testCases.map((tc) => ({
            id: tc.id,
            name: tc.name,
            passed: false,
            error: stderrRaw || "Runtime error",
            durationMs,
          })),
          stdout: stdoutRaw.slice(0, 1000),
          stderr: stderrRaw,
          runtimeError: stderrRaw || "Uncaught syntax or runtime error.",
          durationMs,
          error: stderrRaw || "Submission threw an uncaught syntax or permission error.",
        };
      }

      const parsed = JSON.parse(stdoutRaw.slice(markerIdx + marker.length)) as {
        results: SandboxTestCaseResult[];
        logs?: string[];
        memoryKb?: number;
      };
      const results = Array.isArray(parsed.results) ? parsed.results : [];
      const passedCount = results.filter((r) => r.passed).length;
      const status =
        passedCount === testCases.length && testCases.length > 0 ? "passed" : "failed";

      return {
        status,
        verdict: deriveVerdictFromExecution({
          status,
          passedCount,
          totalCount: testCases.length,
          results,
        }),
        mode,
        language,
        runtimeVersion,
        passedCount,
        totalCount: testCases.length,
        results,
        stdout: Array.isArray(parsed.logs) ? parsed.logs.join("\n") : "",
        stderr: stderrRaw,
        durationMs,
        memoryKb: typeof parsed.memoryKb === "number" ? parsed.memoryKb : null,
      };
    }

    // 2. Python (CPython -I -B)
    if (language === "python") {
      const pyFile = path.join(workDir, "runner.py");
      const hasOps = testCases.some((tc) => Boolean(tc.operations?.length));
      const pyScript = hasOps
        ? buildOperationsPythonDriver(code, testCases, nonce)
        : buildPythonFunctionStdioDriver(code, testCases, nonce);
      fs.writeFileSync(pyFile, pyScript, "utf8");

      const tExec = Date.now();
      const child = runProcess({
        bin: "python3",
        args: ["-I", "-B", pyFile],
        cwd: workDir,
        timeoutMs: cfg.execTimeoutMs,
        extraEnv: { PYTHONDONTWRITEBYTECODE: "1" },
      });
      const durationMs = Math.max(1, Date.now() - tExec);

      if ((child.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT") {
        return {
          status: "timeout",
          verdict: "Time Limit Exceeded",
          mode,
          language,
          runtimeVersion,
          passedCount: 0,
          totalCount: testCases.length,
          results: testCases.map((tc) => ({
            id: tc.id,
            name: tc.name,
            passed: false,
            error: `Execution timed out (${cfg.execTimeoutMs}ms cap)`,
            durationMs,
          })),
          stdout: "",
          stderr: `Python execution exceeded ${cfg.execTimeoutMs}ms timeout.`,
          durationMs,
          error: "Execution timed out.",
        };
      }

      const out = String(child.stdout || "");
      const stderrRaw = sanitizePathsInOutput(String(child.stderr || ""), workDir);
      const marker = `__CAPABL_RES_${nonce}__`;
      const idx = out.indexOf(marker);

      if (detectMemoryLimitError(stderrRaw, child.status, child.signal)) {
        return {
          status: "error",
          verdict: "Memory Limit Exceeded",
          mode,
          language,
          runtimeVersion,
          passedCount: 0,
          totalCount: testCases.length,
          results: [],
          stdout: out.slice(0, 1000),
          stderr: stderrRaw,
          runtimeError: stderrRaw,
          durationMs,
          error: "Memory limit exceeded.",
        };
      }

      if (idx === -1) {
        const isSyntaxErr = /SyntaxError:|IndentationError:|TabError:/.test(stderrRaw);
        return {
          status: "error",
          verdict: isSyntaxErr ? "Compilation Error" : "Runtime Error",
          mode,
          language,
          runtimeVersion,
          passedCount: 0,
          totalCount: testCases.length,
          results: testCases.map((tc) => ({
            id: tc.id,
            name: tc.name,
            passed: false,
            error: stderrRaw || "Python execution error",
            durationMs,
          })),
          stdout: out.slice(0, 2000),
          stderr: stderrRaw,
          ...(isSyntaxErr ? { compileError: stderrRaw } : { runtimeError: stderrRaw }),
          durationMs,
          error: stderrRaw || "Python runtime error.",
        };
      }

      const parsed = JSON.parse(out.slice(idx + marker.length)) as {
        results: SandboxTestCaseResult[];
        logs?: string[];
        memoryKb?: number;
      };
      const results = Array.isArray(parsed.results) ? parsed.results : [];
      const passedCount = results.filter((r) => r.passed).length;
      const status =
        passedCount === testCases.length && testCases.length > 0 ? "passed" : "failed";

      return {
        status,
        verdict: deriveVerdictFromExecution({
          status,
          passedCount,
          totalCount: testCases.length,
          results,
        }),
        mode,
        language,
        runtimeVersion,
        passedCount,
        totalCount: testCases.length,
        results,
        stdout: Array.isArray(parsed.logs)
          ? parsed.logs.join("\n").slice(0, 4000)
          : out.slice(0, idx).trim().slice(0, 4000),
        stderr: stderrRaw,
        durationMs,
        memoryKb: typeof parsed.memoryKb === "number" ? parsed.memoryKb : null,
      };
    }

    // 3. Compiled Languages: C, C++, Java, Go, Rust
    const isStdioOnly = testCases.every(
      (tc) => tc.kind === "stdio" || (tc.stdin !== undefined && !tc.fnName && !tc.operations?.length)
    );
    const hasOps = testCases.some((tc) => Boolean(tc.operations?.length));
    const sig = !isStdioOnly && !hasOps ? inferFunctionSignature({ testCases }) : null;

    let compileRes: ReturnType<typeof runProcess>;
    let execBin = "";
    let execBaseArgs: string[] = [];

    if (language === "c") {
      const cPath = path.join(workDir, "main.c");
      const binPath = path.join(workDir, "sol");
      let sourceText = code;
      if (!isStdioOnly) {
        if (hasOps) {
          const opsSource = buildOperationsCDriver(code, testCases, nonce);
          if (!opsSource) {
            return {
              status: "error",
              verdict: "Internal Execution Error",
              mode,
              language,
              passedCount: 0,
              totalCount: testCases.length,
              results: [],
              stdout: "",
              stderr: "No C test harness available for this challenge.",
              durationMs: Date.now() - totalStart,
              error: "Unsupported challenge harness for C.",
            };
          }
          sourceText = opsSource;
        } else if (sig && sig.isCCompatible) {
          sourceText = buildCFunctionHarness(code, testCases, sig, nonce);
        } else {
          return {
            status: "error",
            verdict: "Internal Execution Error",
            mode,
            language,
            passedCount: 0,
            totalCount: testCases.length,
            results: [],
            stdout: "",
            stderr: "C harness does not support this problem's return/argument signature.",
            durationMs: Date.now() - totalStart,
            error: "C harness incompatible with problem signature.",
          };
        }
      }
      fs.writeFileSync(cPath, sourceText, "utf8");
      compileRes = runProcess({
        bin: "gcc",
        args: ["-std=c17", "-O2", "-Wall", "-pipe", cPath, "-lm", "-o", binPath],
        cwd: workDir,
        timeoutMs: cfg.compileTimeoutMs,
      });
      execBin = binPath;
    } else if (language === "cpp") {
      const cppPath = path.join(workDir, "main.cpp");
      const binPath = path.join(workDir, "sol");
      let sourceText = code;
      if (!isStdioOnly) {
        if (hasOps) {
          const opsSource = buildOperationsCppDriver(code, testCases, nonce);
          if (!opsSource) {
            return {
              status: "error",
              verdict: "Internal Execution Error",
              mode,
              language,
              passedCount: 0,
              totalCount: testCases.length,
              results: [],
              stdout: "",
              stderr: "No C++ test harness available for this challenge.",
              durationMs: Date.now() - totalStart,
              error: "Unsupported challenge harness for C++.",
            };
          }
          sourceText = opsSource;
        } else if (sig && sig.isStaticTyped) {
          sourceText = buildCppFunctionHarness(code, testCases, sig, nonce);
        } else {
          return {
            status: "error",
            verdict: "Internal Execution Error",
            mode,
            language,
            passedCount: 0,
            totalCount: testCases.length,
            results: [],
            stdout: "",
            stderr: "C++ harness requires uniform static types for function problems.",
            durationMs: Date.now() - totalStart,
            error: "C++ harness incompatible with dynamic JSON types.",
          };
        }
      }
      fs.writeFileSync(cppPath, sourceText, "utf8");
      compileRes = runProcess({
        bin: "g++",
        args: ["-std=c++20", "-O2", "-Wall", "-pipe", cppPath, "-o", binPath],
        cwd: workDir,
        timeoutMs: cfg.compileTimeoutMs,
      });
      execBin = binPath;
    } else if (language === "java") {
      let sourceText = code;
      let mainClassName = "Main";
      if (isStdioOnly) {
        const classMatch = code.match(/\bpublic\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/);
        if (classMatch?.[1]) {
          mainClassName = classMatch[1];
        }
      } else if (hasOps) {
        const opsSource = buildOperationsJavaDriver(code, testCases, nonce);
        if (!opsSource) {
          return {
            status: "error",
            verdict: "Internal Execution Error",
            mode,
            language,
            passedCount: 0,
            totalCount: testCases.length,
            results: [],
            stdout: "",
            stderr: "No Java test harness available for this challenge.",
            durationMs: Date.now() - totalStart,
            error: "Unsupported challenge harness for Java.",
          };
        }
        sourceText = opsSource;
      } else if (sig && sig.isStaticTyped) {
        sourceText = buildJavaFunctionHarness(code, testCases, sig, nonce);
      } else {
        return {
          status: "error",
          verdict: "Internal Execution Error",
          mode,
          language,
          passedCount: 0,
          totalCount: testCases.length,
          results: [],
          stdout: "",
          stderr: "Java harness requires uniform static types for function problems.",
          durationMs: Date.now() - totalStart,
          error: "Java harness incompatible with dynamic JSON types.",
        };
      }
      const javaPath = path.join(workDir, `${mainClassName}.java`);
      fs.writeFileSync(javaPath, sourceText, "utf8");
      compileRes = runProcess({
        bin: "javac",
        args: ["--release", "21", "-encoding", "UTF-8", javaPath],
        cwd: workDir,
        timeoutMs: cfg.compileTimeoutMs,
      });
      execBin = "java";
      execBaseArgs = [
        `-Xmx${cfg.memoryMb}m`,
        "-XX:+ExitOnOutOfMemoryError",
        "-cp",
        workDir,
        mainClassName,
      ];
    } else if (language === "go") {
      const goMod = path.join(workDir, "go.mod");
      const binPath = path.join(workDir, "sol");
      fs.writeFileSync(goMod, "module capabl_submission\n\ngo 1.23\n", "utf8");
      const compileFiles: string[] = [];

      if (isStdioOnly) {
        const mainGo = path.join(workDir, "main.go");
        const cleanCode = /^\s*package\s+main\b/m.test(code) ? code : `package main\n\n${code}`;
        fs.writeFileSync(mainGo, cleanCode, "utf8");
        compileFiles.push(mainGo);
      } else if (hasOps) {
        const built = buildOperationsGoDriver(code, testCases, nonce);
        if (!built) {
          return {
            status: "error",
            verdict: "Internal Execution Error",
            mode,
            language,
            passedCount: 0,
            totalCount: testCases.length,
            results: [],
            stdout: "",
            stderr: "No Go test harness available for this challenge.",
            durationMs: Date.now() - totalStart,
            error: "Unsupported challenge harness for Go.",
          };
        }
        const solPath = path.join(workDir, "solution.go");
        const runPath = path.join(workDir, "runner.go");
        fs.writeFileSync(solPath, built.solutionGo, "utf8");
        fs.writeFileSync(runPath, built.runnerGo, "utf8");
        compileFiles.push(solPath, runPath);
      } else if (sig && sig.isStaticTyped) {
        const built = buildGoFunctionHarness(code, testCases, sig, nonce);
        const solPath = path.join(workDir, "solution.go");
        const runPath = path.join(workDir, "runner.go");
        fs.writeFileSync(solPath, built.solutionGo, "utf8");
        fs.writeFileSync(runPath, built.runnerGo, "utf8");
        compileFiles.push(solPath, runPath);
      } else {
        return {
          status: "error",
          verdict: "Internal Execution Error",
          mode,
          language,
          passedCount: 0,
          totalCount: testCases.length,
          results: [],
          stdout: "",
          stderr: "Go harness requires uniform static types for function problems.",
          durationMs: Date.now() - totalStart,
          error: "Go harness incompatible with dynamic JSON types.",
        };
      }

      compileRes = runProcess({
        bin: "go",
        args: ["build", "-o", binPath, ...compileFiles],
        cwd: workDir,
        timeoutMs: cfg.compileTimeoutMs,
        extraEnv: {
          GOPROXY: "off",
          CGO_ENABLED: "0",
          GOCACHE: path.join(workDir, ".gocache"),
          GOPATH: path.join(workDir, ".gopath"),
        },
      });
      execBin = binPath;
    } else {
      // Rust
      const rsPath = path.join(workDir, "main.rs");
      const binPath = path.join(workDir, "sol");
      let sourceText = code;
      if (!isStdioOnly) {
        if (hasOps) {
          const opsSource = buildOperationsRustDriver(code, testCases, nonce);
          if (!opsSource) {
            return {
              status: "error",
              verdict: "Internal Execution Error",
              mode,
              language,
              passedCount: 0,
              totalCount: testCases.length,
              results: [],
              stdout: "",
              stderr: "No Rust test harness available for this challenge.",
              durationMs: Date.now() - totalStart,
              error: "Unsupported challenge harness for Rust.",
            };
          }
          sourceText = opsSource;
        } else if (sig && sig.isStaticTyped) {
          sourceText = buildRustFunctionHarness(code, testCases, sig, nonce);
        } else {
          return {
            status: "error",
            verdict: "Internal Execution Error",
            mode,
            language,
            passedCount: 0,
            totalCount: testCases.length,
            results: [],
            stdout: "",
            stderr: "Rust harness requires uniform static types for function problems.",
            durationMs: Date.now() - totalStart,
            error: "Rust harness incompatible with dynamic JSON types.",
          };
        }
      }
      fs.writeFileSync(rsPath, sourceText, "utf8");
      compileRes = runProcess({
        bin: "rustc",
        args: ["--edition", "2021", "-O", rsPath, "-o", binPath],
        cwd: workDir,
        timeoutMs: cfg.compileTimeoutMs,
      });
      execBin = binPath;
    }

    if (compileRes.error && (compileRes.error as NodeJS.ErrnoException).code === "ENOENT") {
      return {
        status: "sandbox_unavailable",
        verdict: "Internal Execution Error",
        mode: "unavailable",
        language,
        passedCount: 0,
        totalCount: testCases.length,
        results: [],
        stdout: "",
        stderr: `${meta.label} compiler is not installed in this environment.`,
        durationMs: Date.now() - totalStart,
        error: `${meta.label} compiler unavailable.`,
      };
    }

    if ((compileRes.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT" || compileRes.status !== 0) {
      const compErr = sanitizePathsInOutput(
        `${compileRes.stderr || ""}\n${compileRes.stdout || ""}`.trim() ||
          `${meta.label} compilation failed.`,
        workDir
      );
      return {
        status: "error",
        verdict: "Compilation Error",
        mode,
        language,
        runtimeVersion,
        passedCount: 0,
        totalCount: testCases.length,
        results: testCases.map((tc) => ({
          id: tc.id,
          name: tc.name,
          passed: false,
          error: "Compilation failed",
          durationMs: 1,
        })),
        stdout: "",
        stderr: compErr,
        compileError: compErr,
        durationMs: Date.now() - totalStart,
        error: compErr,
      };
    }

    // Execution Phase
    if (isStdioOnly) {
      const results: SandboxTestCaseResult[] = [];
      const stdoutSnippets: string[] = [];
      let stderrCombined = "";
      let totalExecMs = 0;

      for (const tc of testCases) {
        const t0 = Date.now();
        const runRes = runProcess({
          bin: execBin,
          args: execBaseArgs,
          cwd: workDir,
          input: tc.stdin ?? "",
          timeoutMs: cfg.execTimeoutMs,
        });
        const caseMs = Math.max(1, Date.now() - t0);
        totalExecMs += caseMs;

        const caseStderr = sanitizePathsInOutput(String(runRes.stderr || ""), workDir);
        if (caseStderr) {
          stderrCombined = `${stderrCombined}\n${caseStderr}`.trim().slice(0, 4000);
        }

        if ((runRes.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT") {
          return {
            status: "timeout",
            verdict: "Time Limit Exceeded",
            mode,
            language,
            runtimeVersion,
            passedCount: results.filter((r) => r.passed).length,
            totalCount: testCases.length,
            results: [
              ...results,
              ...testCases.slice(results.length).map((rem) => ({
                id: rem.id,
                name: rem.name,
                passed: false,
                expected: normalizeStdout(rem.expectedStdout || ""),
                error: `Time limit exceeded (${cfg.execTimeoutMs}ms)`,
                durationMs: caseMs,
              })),
            ],
            stdout: stdoutSnippets.join("\n---\n").slice(0, 4000),
            stderr: stderrCombined || `Execution exceeded ${cfg.execTimeoutMs}ms time limit.`,
            durationMs: totalExecMs,
            error: `Time Limit Exceeded (${cfg.execTimeoutMs}ms).`,
          };
        }

        if (detectMemoryLimitError(caseStderr, runRes.status, runRes.signal)) {
          return {
            status: "error",
            verdict: "Memory Limit Exceeded",
            mode,
            language,
            runtimeVersion,
            passedCount: results.filter((r) => r.passed).length,
            totalCount: testCases.length,
            results,
            stdout: stdoutSnippets.join("\n---\n").slice(0, 4000),
            stderr: stderrCombined,
            runtimeError: stderrCombined,
            durationMs: totalExecMs,
            error: "Memory Limit Exceeded.",
          };
        }

        if (runRes.status !== 0 || runRes.signal) {
          const rtMsg =
            caseStderr ||
            (runRes.signal
              ? `Process terminated by signal ${runRes.signal}`
              : `Process exited with code ${runRes.status}`);
          return {
            status: "error",
            verdict: "Runtime Error",
            mode,
            language,
            runtimeVersion,
            passedCount: results.filter((r) => r.passed).length,
            totalCount: testCases.length,
            results: [
              ...results,
              ...testCases.slice(results.length).map((rem) => ({
                id: rem.id,
                name: rem.name,
                passed: false,
                expected: normalizeStdout(rem.expectedStdout || ""),
                error: rtMsg,
                durationMs: caseMs,
              })),
            ],
            stdout: String(runRes.stdout || "").slice(0, 4000),
            stderr: stderrCombined || rtMsg,
            runtimeError: rtMsg,
            durationMs: totalExecMs,
            error: rtMsg,
          };
        }

        const rawOut = String(runRes.stdout || "");
        if (stdoutSnippets.length < 5 && rawOut.trim()) {
          stdoutSnippets.push(rawOut.trim().slice(0, 1000));
        }
        const actual = normalizeStdout(rawOut);
        const expected = normalizeStdout(tc.expectedStdout || "");
        results.push({
          id: tc.id,
          name: tc.name,
          passed: actual === expected,
          actual,
          expected,
          durationMs: caseMs,
        });
      }

      const passedCount = results.filter((r) => r.passed).length;
      const status =
        passedCount === testCases.length && testCases.length > 0 ? "passed" : "failed";
      return {
        status,
        verdict: deriveVerdictFromExecution({
          status,
          passedCount,
          totalCount: testCases.length,
          results,
        }),
        mode,
        language,
        runtimeVersion,
        passedCount,
        totalCount: testCases.length,
        results,
        stdout: stdoutSnippets.join("\n---\n").slice(0, 4000),
        stderr: stderrCombined,
        durationMs: Math.max(1, totalExecMs),
      };
    }

    // Function / Operations compiled single-binary execution
    const tExec = Date.now();
    const runRes = runProcess({
      bin: execBin,
      args: execBaseArgs,
      cwd: workDir,
      timeoutMs: cfg.execTimeoutMs,
    });
    const durationMs = Math.max(1, Date.now() - tExec);
    const stderrRaw = sanitizePathsInOutput(String(runRes.stderr || ""), workDir);

    if ((runRes.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT") {
      return {
        status: "timeout",
        verdict: "Time Limit Exceeded",
        mode,
        language,
        runtimeVersion,
        passedCount: 0,
        totalCount: testCases.length,
        results: testCases.map((tc) => ({
          id: tc.id,
          name: tc.name,
          passed: false,
          error: `Time limit exceeded (${cfg.execTimeoutMs}ms)`,
          durationMs,
        })),
        stdout: "",
        stderr: stderrRaw || `Execution exceeded ${cfg.execTimeoutMs}ms timeout.`,
        durationMs,
        error: "Time Limit Exceeded.",
      };
    }

    if (detectMemoryLimitError(stderrRaw, runRes.status, runRes.signal)) {
      return {
        status: "error",
        verdict: "Memory Limit Exceeded",
        mode,
        language,
        runtimeVersion,
        passedCount: 0,
        totalCount: testCases.length,
        results: [],
        stdout: "",
        stderr: stderrRaw,
        runtimeError: stderrRaw,
        durationMs,
        error: "Memory Limit Exceeded.",
      };
    }

    if (runRes.status !== 0 || runRes.signal) {
      const rtErr =
        stderrRaw ||
        (runRes.signal
          ? `Process terminated by signal ${runRes.signal}`
          : `Process exited with code ${runRes.status}`);
      return {
        status: "error",
        verdict: "Runtime Error",
        mode,
        language,
        runtimeVersion,
        passedCount: 0,
        totalCount: testCases.length,
        results: testCases.map((tc) => ({
          id: tc.id,
          name: tc.name,
          passed: false,
          error: rtErr,
          durationMs,
        })),
        stdout: String(runRes.stdout || "").slice(0, 2000),
        stderr: rtErr,
        runtimeError: rtErr,
        durationMs,
        error: rtErr,
      };
    }

    const parsed = parseCaseMarkerOutput(String(runRes.stdout || ""), testCases, nonce);
    const passedCount = parsed.results.filter((r) => r.passed).length;
    const status =
      passedCount === testCases.length && testCases.length > 0 ? "passed" : "failed";

    return {
      status,
      verdict: deriveVerdictFromExecution({
        status,
        passedCount,
        totalCount: testCases.length,
      }),
      mode,
      language,
      runtimeVersion,
      passedCount,
      totalCount: testCases.length,
      results: parsed.results,
      stdout: parsed.cleanStdout,
      stderr: stderrRaw,
      durationMs,
    };
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

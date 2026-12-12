import crypto from "node:crypto";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const PORT = Number(process.env.PORT || 8080);
const SECRET = process.env.SANDBOX_API_SECRET?.trim() || "";
const MAX_BODY_BYTES = 128 * 1024;
const MAX_OUTPUT_BYTES = 64 * 1024;
const MAX_CONCURRENT = Number(process.env.SANDBOX_MAX_CONCURRENT || 8);
const TIME_SKEW_SECONDS = 60;
const EXEC_TIMEOUT_MS = 2500;
const COMPILE_TIMEOUT_MS = 12000;

let activeJobs = 0;

function timingSafeCompare(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyBearer(req) {
  if (!SECRET) return false;
  const auth = req.headers.authorization || "";
  return auth.startsWith("Bearer ") && timingSafeCompare(auth.slice(7), SECRET);
}

function verifyRequestAuth(req, rawBody) {
  if (!verifyBearer(req)) return false;

  const ts = String(req.headers["x-capabl-timestamp"] || "");
  const sig = String(req.headers["x-capabl-signature"] || "");
  const tsNum = Number(ts);
  if (!Number.isFinite(tsNum)) return false;

  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsNum) > TIME_SKEW_SECONDS) return false;

  const expectedSig =
    "sha256=" +
    crypto
      .createHmac("sha256", SECRET)
      .update(`${ts}.${rawBody}`)
      .digest("hex");

  return timingSafeCompare(sig, expectedSig);
}

function probeBinary(bin, args) {
  try {
    const res = spawnSync(bin, args, {
      encoding: "utf8",
      timeout: 2500,
      shell: false,
      env: { PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/local/go/bin" },
    });
    if (res.error || res.status !== 0) return { available: false, version: null };
    const line = `${res.stdout || ""}\n${res.stderr || ""}`.trim().split(/\r?\n/)[0]?.trim() || null;
    return { available: true, version: line };
  } catch {
    return { available: false, version: null };
  }
}

function getCapabilitiesPayload() {
  const gcc = probeBinary("gcc", ["--version"]);
  const gpp = probeBinary("g++", ["--version"]);
  const javac = probeBinary("javac", ["--version"]);
  const java = probeBinary("java", ["--version"]);
  const py = probeBinary("python3", ["--version"]);
  const node = probeBinary(process.execPath, ["--version"]);
  const tsc = probeBinary("tsc", ["--version"]);
  const go = probeBinary("go", ["version"]);
  const rust = probeBinary("rustc", ["--version"]);

  return {
    ok: true,
    languages: {
      c: gcc,
      cpp: gpp,
      java: {
        available: javac.available && java.available,
        version: javac.version || java.version,
      },
      python: py,
      javascript: { available: node.available, version: node.available ? `Node.js ${node.version}` : null },
      typescript: {
        available: node.available && tsc.available,
        version: node.available && tsc.available ? `tsc ${tsc.version} + Node ${node.version}` : null,
      },
      go,
      rust,
    },
  };
}

function normOut(s) {
  return String(s || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trimEnd())
    .join("\n")
    .trim();
}

function sanitizePaths(raw, workDir) {
  return String(raw || "")
    .split(workDir)
    .join("/sandbox")
    .replace(/\/tmp\/capabl-job-[^\s:]+/g, "/sandbox")
    .slice(0, 4000);
}

function toCamelCase(name) {
  return name.replace(/_([a-zA-Z0-9])/g, (_, ch) => ch.toUpperCase());
}

function toSnakeCase(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[-\s]+/g, "_")
    .toLowerCase();
}

function toPascalCase(name) {
  const c = toCamelCase(name);
  return c ? c.charAt(0).toUpperCase() + c.slice(1) : "Solve";
}

function runProc(bin, args, cwd, input, timeoutMs, extraEnv = {}) {
  const hasGnuTime = process.platform === "linux" && fsSync.existsSync("/usr/bin/time");
  const finalBin = hasGnuTime && !args.includes("--version") ? "/usr/bin/time" : bin;
  const finalArgs = hasGnuTime && !args.includes("--version") ? ["-f", "__CAPABL_MEM__%M", bin, ...args] : args;

  const res = spawnSync(finalBin, finalArgs, {
    cwd,
    input,
    encoding: "utf8",
    timeout: timeoutMs,
    killSignal: "SIGKILL",
    maxBuffer: MAX_OUTPUT_BYTES,
    shell: false,
    env: {
      PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/local/go/bin",
      HOME: cwd,
      TMPDIR: cwd,
      LANG: "C.UTF-8",
      LC_ALL: "C.UTF-8",
      ...extraEnv,
    },
  });

  let stderr = String(res.stderr || "");
  let memoryKb = null;
  const memMatch = stderr.match(/__CAPABL_MEM__(\d+)/);
  if (memMatch) {
    memoryKb = Number(memMatch[1]);
    stderr = stderr.replace(/\n?__CAPABL_MEM__\d+\n?/g, "\n").trim();
  }
  return { ...res, stderr, memoryKb };
}

function inferType(val) {
  if (typeof val === "boolean") return "bool";
  if (typeof val === "string") return "string";
  if (typeof val === "number") return Number.isInteger(val) ? "int" : "double";
  if (Array.isArray(val)) {
    if (val.length === 0) return "empty[]";
    let merged = null;
    for (const item of val) {
      const t = inferType(item);
      merged = merged ? mergeType(merged, t) : t;
      if (merged === "dynamic") return "dynamic";
    }
    if (!merged || merged === "empty[]") return "dynamic";
    return `${merged}[]`;
  }
  return "dynamic";
}

function mergeType(a, b) {
  if (a === b) return a;
  if (a === "dynamic" || b === "dynamic") return "dynamic";
  if (a === "empty[]" && b.endsWith("[]")) return b;
  if (b === "empty[]" && a.endsWith("[]")) return a;
  if ((a === "int" && b === "double") || (a === "double" && b === "int")) return "double";
  if ((a === "int[]" && b === "double[]") || (a === "double[]" && b === "int[]")) return "double[]";
  return "dynamic";
}

function inferSig(testCases) {
  const first = testCases.find((tc) => tc.fnName);
  if (!first?.fnName) return null;
  const fnName = first.fnName;
  const camelName = toCamelCase(fnName);
  const snakeName = toSnakeCase(fnName);
  const maxArity = testCases.reduce((m, tc) => Math.max(m, Array.isArray(tc.args) ? tc.args.length : 0), 0);
  const paramTypes = Array.from({ length: maxArity }, () => "empty[]");
  const seen = Array.from({ length: maxArity }, () => false);
  let returnType = null;
  for (const tc of testCases) {
    const args = Array.isArray(tc.args) ? tc.args : [];
    for (let i = 0; i < maxArity; i++) {
      const t = inferType(args[i]);
      paramTypes[i] = seen[i] ? mergeType(paramTypes[i], t) : t;
      seen[i] = true;
    }
    const rt = inferType(tc.expected);
    returnType = returnType ? mergeType(returnType, rt) : rt;
  }
  const finalParams = paramTypes.map((t) => (t === "empty[]" ? "int[]" : t));
  const finalRet = returnType === "empty[]" ? "int[]" : returnType || "dynamic";
  const isStaticTyped = finalRet !== "dynamic" && finalParams.every((t) => t !== "dynamic");
  const cRetOk = ["int", "double", "bool", "string"].includes(finalRet);
  const cParOk = finalParams.every((t) => ["int", "double", "bool", "string", "int[]", "double[]", "bool[]", "string[]"].includes(t));
  return {
    fnName,
    camelName,
    snakeName,
    paramTypes: finalParams,
    returnType: finalRet,
    isStaticTyped,
    isCCompatible: isStaticTyped && cRetOk && cParOk,
  };
}

function cppLit(v, t) {
  if (t === "int") return `${Math.trunc(Number(v))}LL`;
  if (t === "double") {
    const n = Number(v);
    return Number.isInteger(n) ? `${n}.0` : String(n);
  }
  if (t === "bool") return v ? "true" : "false";
  if (t === "string") return `std::string(${JSON.stringify(String(v ?? ""))})`;
  const elem = t.slice(0, -2);
  return `{${(Array.isArray(v) ? v : []).map((x) => cppLit(x, elem)).join(", ")}}`;
}

function cppTypeStr(t) {
  if (t === "int") return "long long";
  if (t === "double") return "double";
  if (t === "bool") return "bool";
  if (t === "string") return "std::string";
  if (t.endsWith("[]")) return `std::vector<${cppTypeStr(t.slice(0, -2))}>`;
  return "std::string";
}

function javaLit(v, t) {
  if (t === "int") return `${Math.trunc(Number(v))}L`;
  if (t === "double") {
    const n = Number(v);
    return Number.isInteger(n) ? `${n}.0` : String(n);
  }
  if (t === "bool") return v ? "true" : "false";
  if (t === "string") return JSON.stringify(String(v ?? ""));
  const elem = t.slice(0, -2);
  return `new ${javaTypeStr(t)}{${(Array.isArray(v) ? v : []).map((x) => javaLit(x, elem)).join(", ")}}`;
}

function javaTypeStr(t) {
  if (t === "int") return "long";
  if (t === "double") return "double";
  if (t === "bool") return "boolean";
  if (t === "string") return "String";
  if (t.endsWith("[]")) return `${javaTypeStr(t.slice(0, -2))}[]`;
  return "Object";
}

function goLit(v, t) {
  if (t === "int") return `int64(${Math.trunc(Number(v))})`;
  if (t === "double") return `float64(${Number(v)})`;
  if (t === "bool") return v ? "true" : "false";
  if (t === "string") return JSON.stringify(String(v ?? ""));
  const elem = t.slice(0, -2);
  return `${goTypeStr(t)}{${(Array.isArray(v) ? v : []).map((x) => goLit(x, elem)).join(", ")}}`;
}

function goTypeStr(t) {
  if (t === "int") return "int64";
  if (t === "double") return "float64";
  if (t === "bool") return "bool";
  if (t === "string") return "string";
  if (t.endsWith("[]")) return `[]${goTypeStr(t.slice(0, -2))}`;
  return "any";
}

function rustLit(v, t) {
  if (t === "int") return `${Math.trunc(Number(v))}i64`;
  if (t === "double") {
    const n = Number(v);
    return Number.isInteger(n) ? `${n}.0f64` : `${n}f64`;
  }
  if (t === "bool") return v ? "true" : "false";
  if (t === "string") return `${JSON.stringify(String(v ?? ""))}.to_string()`;
  const elem = t.slice(0, -2);
  return `vec![${(Array.isArray(v) ? v : []).map((x) => rustLit(x, elem)).join(", ")}]`;
}

function parseMarkerCases(stdoutRaw, testCases, nonce) {
  const prefix = `__CAPABL_CASE_${nonce}__`;
  const errPrefix = `__CAPABL_ERR_${nonce}__`;
  const byIdx = new Map();
  const cleanLines = [];

  for (const line of String(stdoutRaw || "").split(/\r?\n/)) {
    if (line.startsWith(prefix)) {
      const parts = line.slice(prefix.length).split("__");
      if (parts.length >= 4) {
        const idx = Number(parts[0]);
        const tc = testCases[idx];
        if (tc) {
          byIdx.set(idx, {
            id: tc.id,
            name: tc.name,
            passed: parts[1] === "1",
            actual: parts.slice(3).join("__"),
            expected: JSON.stringify(tc.expected),
            durationMs: Math.max(1, Number(parts[2]) || 1),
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
        const tc = testCases[idx];
        if (tc) {
          byIdx.set(idx, {
            id: tc.id,
            name: tc.name,
            passed: false,
            expected: JSON.stringify(tc.expected),
            error: rest.slice(sep + 2).slice(0, 500),
            durationMs: 1,
          });
        }
      }
      continue;
    }
    cleanLines.push(line);
  }

  const results = testCases.map(
    (tc, i) =>
      byIdx.get(i) ?? {
        id: tc.id,
        name: tc.name,
        passed: false,
        expected: JSON.stringify(tc.expected),
        error: "Test case did not complete.",
        durationMs: 1,
      }
  );
  return { results, cleanStdout: cleanLines.join("\n").trim().slice(0, 4000) };
}

async function executeIsolatedJob({ language, code, testCases }) {
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), "capabl-job-"));
  const nonce = crypto.randomBytes(6).toString("hex");
  const marker = `__CAPABL_RES_${nonce}__`;

  try {
    if (language === "javascript" || language === "typescript") {
      let runnableJs = code;
      if (language === "typescript") {
        const tsFile = path.join(workDir, "submission.ts");
        await fs.writeFile(tsFile, code, "utf8");
        const comp = spawnSync(
          "tsc",
          ["--target", "ES2022", "--module", "CommonJS", "--lib", "ES2022", "--skipLibCheck", "--noResolve", "--outDir", workDir, tsFile],
          { cwd: workDir, encoding: "utf8", timeout: COMPILE_TIMEOUT_MS, shell: false }
        );
        const jsOut = path.join(workDir, "submission.js");
        if (comp.status !== 0 || !fsSync.existsSync(jsOut)) {
          const msg = sanitizePaths(`${comp.stdout || ""}\n${comp.stderr || ""}`.trim(), workDir) || "TypeScript compilation failed.";
          return {
            status: "error",
            verdict: "Compilation Error",
            results: testCases.map((tc) => ({ id: tc.id, name: tc.name, passed: false, error: "Compilation failed", durationMs: 1 })),
            stdout: "",
            stderr: msg,
            compileError: msg,
            error: msg,
          };
        }
        runnableJs = await fs.readFile(jsOut, "utf8");
      }

      const uniqueFns = Array.from(
        new Set(
          testCases
            .flatMap((tc) => (tc.fnName ? [tc.fnName, toCamelCase(tc.fnName)] : []))
            .filter((id) => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(id))
        )
      );
      const fnEntries = uniqueFns.map((id) => `...(typeof ${id} === "function" ? { ${JSON.stringify(id)}: ${id} } : {}),`).join("\n");
      const branches = testCases
        .map((tc) => {
          const mode = tc.kind || (tc.fnName ? "function" : tc.stdin !== undefined ? "stdio" : "expression");
          if (mode === "stdio") {
            return `case ${JSON.stringify(tc.id)}: {
              __activeStdin = tc.stdin || ""; __caseOut.length = 0;
              if (typeof solve !== "function") throw new Error("Define function solve(input)");
              const r = solve(__activeStdin);
              const outStr = r !== undefined && r !== null ? String(r) : __caseOut.join("\\n");
              actual = __norm(outStr); expectedFormatted = __norm(tc.expectedStdout || "");
              passed = actual === expectedFormatted; break;
            }`;
          }
          if (mode === "function" && tc.fnName) {
            const camel = toCamelCase(tc.fnName);
            return `case ${JSON.stringify(tc.id)}: {
              const fn = __fnMap[${JSON.stringify(tc.fnName)}] || __fnMap[${JSON.stringify(camel)}];
              if (typeof fn !== "function") throw new Error("Missing expected function");
              const raw = fn(...(Array.isArray(tc.args) ? tc.args : []));
              passed = JSON.stringify(raw) === JSON.stringify(tc.expected);
              actual = JSON.stringify(raw); expectedFormatted = JSON.stringify(tc.expected); break;
            }`;
          }
          return `case ${JSON.stringify(tc.id)}: {
            const raw = (() => { ${tc.expression || "return undefined;"} })();
            passed = JSON.stringify(raw) === JSON.stringify(tc.expected);
            actual = JSON.stringify(raw); expectedFormatted = JSON.stringify(tc.expected); break;
          }`;
        })
        .join("\n");

      const filePath = path.join(workDir, "runner.js");
      await fs.writeFile(
        filePath,
        `"use strict";
const exports = {}; const module = { exports };
let __activeStdin = ""; const __caseOut = []; const __logs = [];
const __blocked = new Set(["net","node:net","http","node:http","https","node:https","tls","node:tls","dns","node:dns","dgram","node:dgram"]);
const Module = require("node:module"); const origLoad = Module._load;
Module._load = function(req, p, m) { if (__blocked.has(String(req))) { const e = new Error("Network disabled"); e.code = "ERR_NETWORK_DISABLED"; throw e; } return origLoad.call(this, req, p, m); };
globalThis.fetch = undefined; globalThis.WebSocket = undefined;
console.log = (...a) => { const s = a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "); __caseOut.push(s); if (__logs.length < 30) __logs.push(s); };
${runnableJs}
const __fnMap = { ${fnEntries} ...(exports || {}) };
const __cases = ${JSON.stringify(testCases)};
const __norm = (s) => String(s || "").replace(/\\r\\n/g, "\\n").split("\\n").map((l) => l.trimEnd()).join("\\n").trim();
const __results = [];
for (const tc of __cases) {
  const t0 = Date.now();
  try {
    let actual = "", expectedFormatted = "", passed = false;
    switch (tc.id) { ${branches} }
    __results.push({ id: tc.id, name: tc.name, passed, actual, expected: expectedFormatted, durationMs: Math.max(1, Date.now() - t0) });
  } catch (err) {
    __results.push({ id: tc.id, name: tc.name, passed: false, expected: tc.kind === "stdio" ? __norm(tc.expectedStdout || "") : JSON.stringify(tc.expected), error: String(err?.message || err).slice(0, 500), durationMs: Math.max(1, Date.now() - t0) });
  }
}
process.stdout.write(${JSON.stringify(marker)} + JSON.stringify({ results: __results, logs: __logs, memoryKb: Math.round(process.memoryUsage().rss / 1024) }));
`,
        "utf8"
      );

      const child = runProc(
        process.execPath,
        ["--permission", "--disallow-code-generation-from-strings", "--max-old-space-size=64", filePath],
        workDir,
        undefined,
        EXEC_TIMEOUT_MS,
        { NODE_ENV: "production" }
      );
      if (child.error?.code === "ETIMEDOUT") {
        return { status: "timeout", verdict: "Time Limit Exceeded", results: testCases.map((tc) => ({ id: tc.id, name: tc.name, passed: false, error: "Timed out", durationMs: EXEC_TIMEOUT_MS })), stderr: "Execution exceeded 2500ms timeout." };
      }
      const out = String(child.stdout || "");
      const idx = out.indexOf(marker);
      if (idx === -1) {
        const err = sanitizePaths(child.stderr, workDir) || "Runtime error";
        return { status: "error", verdict: "Runtime Error", results: [], stdout: out.slice(0, 2000), stderr: err, runtimeError: err, memoryKb: child.memoryKb };
      }
      const parsed = JSON.parse(out.slice(idx + marker.length));
      const results = Array.isArray(parsed.results) ? parsed.results : [];
      const passedCount = results.filter((r) => r.passed).length;
      const status = passedCount === testCases.length && testCases.length > 0 ? "passed" : "failed";
      return {
        status,
        verdict: status === "passed" ? "Accepted" : "Wrong Answer",
        results,
        stdout: Array.isArray(parsed.logs) ? parsed.logs.join("\n").slice(0, 4000) : "",
        stderr: sanitizePaths(child.stderr, workDir),
        memoryKb: parsed.memoryKb ?? child.memoryKb,
      };
    }

    if (language === "python") {
      const filePath = path.join(workDir, "runner.py");
      const pyScript = `import io, json, resource, sys, time
for mod in ("socket", "http", "urllib", "subprocess"):
    sys.modules[mod] = None
def __norm(s): return "\\n".join(l.rstrip() for l in str(s or "").replace("\\r\\n", "\\n").splitlines()).strip()
def __snake(n): return "".join(("_" + c.lower() if c.isupper() and i > 0 else c.lower()) for i, c in enumerate(n))
__cases = json.loads(${JSON.stringify(JSON.stringify(testCases))})
__code = ${JSON.stringify(code)}
__compiled = compile(__code, "submission.py", "exec")
__stdio_only = all((tc.get("kind") == "stdio" or ("stdin" in tc and not tc.get("fnName"))) for tc in __cases)
__results = []
__logs = []
if not __stdio_only:
    __ns = {"__name__": "__main__"}
    exec(__compiled, __ns)
    for tc in __cases:
        t0 = time.time()
        try:
            ops = tc.get("operations") or []
            if ops:
                inst = None
                actual = []
                for step in ops:
                    op = step.get("op")
                    if op == "init":
                        inst = __ns[tc["className"]](*(step.get("args") or []))
                    elif op == "fn":
                        fn_n = step.get("fnName") or tc.get("fnName") or ""
                        fn = __ns.get(__snake(fn_n)) or __ns.get(fn_n)
                        val = fn(*(step.get("args") or []))
                        if step.get("expectReturn", True): actual.append(val)
                    else:
                        m = step.get("method", "")
                        fn = getattr(inst, __snake(m), None) or getattr(inst, m)
                        val = fn(*(step.get("args") or []))
                        if step.get("expectReturn", True): actual.append(val)
                val = actual if isinstance(tc.get("expected"), list) else actual[0]
            else:
                fn_n = tc.get("fnName") or ""
                fn = __ns.get(__snake(fn_n)) or __ns.get(fn_n)
                val = fn(*(tc.get("args") or []))
            ok = json.dumps(val) == json.dumps(tc.get("expected"))
            __results.append({"id": tc["id"], "name": tc["name"], "passed": ok, "actual": json.dumps(val), "expected": json.dumps(tc.get("expected")), "durationMs": max(1, int((time.time() - t0) * 1000))})
        except Exception as e:
            __results.append({"id": tc["id"], "name": tc["name"], "passed": False, "expected": json.dumps(tc.get("expected")), "error": str(e)[:500], "durationMs": max(1, int((time.time() - t0) * 1000))})
else:
    for tc in __cases:
        t0 = time.time()
        sin = tc.get("stdin") or ""
        old_in, old_out = sys.stdin, sys.stdout
        buf = io.StringIO()
        sys.stdin, sys.stdout = io.StringIO(sin), buf
        ns = {"__name__": "__main__"}
        try:
            exec(__compiled, ns)
            sfn = ns.get("solve")
            if callable(sfn) and not buf.getvalue().strip():
                try: ret = sfn(sin)
                except TypeError: ret = sfn()
                if ret is not None and not buf.getvalue().strip(): buf.write(str(ret))
        except Exception as e:
            sys.stdin, sys.stdout = old_in, old_out
            __results.append({"id": tc["id"], "name": tc["name"], "passed": False, "expected": __norm(tc.get("expectedStdout") or ""), "error": str(e)[:500], "durationMs": max(1, int((time.time() - t0) * 1000))})
            continue
        finally:
            sys.stdin, sys.stdout = old_in, old_out
        act = __norm(buf.getvalue())
        exp = __norm(tc.get("expectedStdout") or "")
        if buf.getvalue() and len(__logs) < 10: __logs.append(buf.getvalue()[:1000])
        __results.append({"id": tc["id"], "name": tc["name"], "passed": act == exp, "actual": act, "expected": exp, "durationMs": max(1, int((time.time() - t0) * 1000))})
print("\\n" + ${JSON.stringify(marker)} + json.dumps({"results": __results, "logs": __logs, "memoryKb": int(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss)}))
`;
      await fs.writeFile(filePath, pyScript, "utf8");
      const child = runProc("python3", ["-I", "-B", filePath], workDir, undefined, EXEC_TIMEOUT_MS, { PYTHONDONTWRITEBYTECODE: "1" });
      if (child.error?.code === "ETIMEDOUT") {
        return { status: "timeout", verdict: "Time Limit Exceeded", results: testCases.map((tc) => ({ id: tc.id, name: tc.name, passed: false, error: "Timed out", durationMs: EXEC_TIMEOUT_MS })), stderr: "Execution exceeded 2500ms timeout." };
      }
      const out = String(child.stdout || "");
      const idx = out.indexOf(marker);
      if (idx === -1) {
        const err = sanitizePaths(child.stderr, workDir) || "Python error";
        const isSyntax = /SyntaxError:|IndentationError:/.test(err);
        return {
          status: "error",
          verdict: isSyntax ? "Compilation Error" : "Runtime Error",
          results: [],
          stdout: out.slice(0, 2000),
          stderr: err,
          ...(isSyntax ? { compileError: err } : { runtimeError: err }),
          memoryKb: child.memoryKb,
        };
      }
      const parsed = JSON.parse(out.slice(idx + marker.length));
      const results = Array.isArray(parsed.results) ? parsed.results : [];
      const passedCount = results.filter((r) => r.passed).length;
      const status = passedCount === testCases.length && testCases.length > 0 ? "passed" : "failed";
      return {
        status,
        verdict: status === "passed" ? "Accepted" : "Wrong Answer",
        results,
        stdout: Array.isArray(parsed.logs) ? parsed.logs.join("\n").slice(0, 4000) : "",
        stderr: sanitizePaths(child.stderr, workDir),
        memoryKb: parsed.memoryKb ?? child.memoryKb,
      };
    }

    // Compiled languages: c, cpp, java, go, rust
    const isStdioOnly = testCases.every((tc) => tc.kind === "stdio" || (tc.stdin !== undefined && !tc.fnName && !tc.operations?.length));
    const sig = !isStdioOnly ? inferSig(testCases) : null;
    let comp = null;
    let execBin = "";
    let execArgs = [];

    if (language === "c") {
      const cPath = path.join(workDir, "main.c");
      const binPath = path.join(workDir, "sol");
      let src = code;
      if (!isStdioOnly) {
        if (!sig || !sig.isCCompatible) return { status: "error", verdict: "Internal Execution Error", results: [], stderr: "C harness incompatible with signature.", error: "Unsupported signature for C." };
        const cases = testCases.map((tc, idx) => {
          const args = Array.isArray(tc.args) ? tc.args : [];
          const decls = []; const cArgs = [];
          sig.paramTypes.forEach((pt, i) => {
            if (pt === "int") { decls.push(`long long _a${i} = ${Math.trunc(Number(args[i]))}LL;`); cArgs.push(`_a${i}`); }
            else if (pt === "double") { decls.push(`double _a${i} = ${Number(args[i])};`); cArgs.push(`_a${i}`); }
            else if (pt === "bool") { decls.push(`bool _a${i} = ${args[i] ? "true" : "false"};`); cArgs.push(`_a${i}`); }
            else if (pt === "string") { decls.push(`const char* _a${i} = ${JSON.stringify(String(args[i] ?? ""))};`); cArgs.push(`_a${i}`); }
            else if (pt === "int[]") { const a = args[i] || []; decls.push(a.length ? `long long _a${i}[] = {${a.map((x) => `${Math.trunc(Number(x))}LL`).join(",")}}; int _a${i}_l = ${a.length};` : `const long long* _a${i} = NULL; int _a${i}_l = 0;`); cArgs.push(`_a${i}`, `_a${i}_l`); }
          });
          const call = `${sig.snakeName}(${cArgs.join(",")})`;
          if (sig.returnType === "bool") return `{ ${decls.join(" ")} bool act = ${call}; bool exp = ${tc.expected ? "true" : "false"}; printf("\\n__CAPABL_CASE_${nonce}__%d__%d__1__%s\\n", ${idx}, act == exp ? 1 : 0, act ? "true" : "false"); }`;
          if (sig.returnType === "string") return `{ ${decls.join(" ")} const char* act = ${call}; int ok = act && strcmp(act, ${JSON.stringify(String(tc.expected ?? ""))}) == 0; printf("\\n__CAPABL_CASE_${nonce}__%d__%d__1__%s\\n", ${idx}, ok, act ? act : ""); }`;
          return `{ ${decls.join(" ")} long long act = ${call}; long long exp = ${Math.trunc(Number(tc.expected))}LL; printf("\\n__CAPABL_CASE_${nonce}__%d__%d__1__%lld\\n", ${idx}, act == exp ? 1 : 0, act); }`;
        }).join("\n");
        src = `#include <stdio.h>\n#include <stdlib.h>\n#include <stdbool.h>\n#include <string.h>\n${code}\nint main(void){ ${cases} return 0; }`;
      }
      await fs.writeFile(cPath, src, "utf8");
      comp = spawnSync("gcc", ["-std=c17", "-O2", "-Wall", "-pipe", cPath, "-lm", "-o", binPath], { cwd: workDir, encoding: "utf8", timeout: COMPILE_TIMEOUT_MS });
      execBin = binPath;
    } else if (language === "cpp") {
      const cppPath = path.join(workDir, "main.cpp");
      const binPath = path.join(workDir, "sol");
      let src = code;
      if (!isStdioOnly) {
        if (!sig || !sig.isStaticTyped) return { status: "error", verdict: "Internal Execution Error", results: [], stderr: "C++ harness incompatible with dynamic types.", error: "Unsupported signature for C++." };
        const fnRef = /\bclass\s+Solution\b/.test(code) ? `Solution{}.${sig.camelName}` : sig.camelName;
        const cases = testCases.map((tc, idx) => {
          const args = Array.isArray(tc.args) ? tc.args : [];
          const cArgs = sig.paramTypes.map((pt, i) => `${cppTypeStr(pt)}(${cppLit(args[i], pt)})`).join(", ");
          const exp = `${cppTypeStr(sig.returnType)}(${cppLit(tc.expected, sig.returnType)})`;
          return `{ auto act = ${fnRef}(${cArgs}); auto exp = ${exp}; bool ok = (act == exp); std::cout << "\\n__CAPABL_CASE_${nonce}__" << ${idx} << "__" << (ok ? 1 : 0) << "__1__" << __cj(act) << "\\n"; }`;
        }).join("\n");
        src = `#include <iostream>\n#include <vector>\n#include <string>\n#include <algorithm>\n#include <cmath>\nusing namespace std;\n${code}\nstatic string __cj(long long v){return to_string(v);} static string __cj(bool v){return v?"true":"false";} static string __cj(double v){return to_string(v);} static string __cj(const string& v){return "\\""+v+"\\"";}\ntemplate<typename T> static string __cj(const vector<T>& v){string o="["; for(size_t i=0;i<v.size();i++){if(i)o+=","; o+=__cj(v[i]);} return o+"]";}\nint main(){ ${cases} return 0; }`;
      }
      await fs.writeFile(cppPath, src, "utf8");
      comp = spawnSync("g++", ["-std=c++20", "-O2", "-Wall", "-pipe", cppPath, "-o", binPath], { cwd: workDir, encoding: "utf8", timeout: COMPILE_TIMEOUT_MS });
      execBin = binPath;
    } else if (language === "java") {
      let src = code;
      let mainClass = "Main";
      if (isStdioOnly) {
        const m = code.match(/\bpublic\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/);
        if (m?.[1]) mainClass = m[1];
      } else {
        if (!sig || !sig.isStaticTyped) return { status: "error", verdict: "Internal Execution Error", results: [], stderr: "Java harness incompatible with dynamic types.", error: "Unsupported signature for Java." };
        const clean = code.replace(/\bpublic\s+class\s+/g, "class ");
        const wrapped = /\bclass\s+Solution\b/.test(clean) ? clean : `class Solution {\n${clean}\n}`;
        const cases = testCases.map((tc, idx) => {
          const args = Array.isArray(tc.args) ? tc.args : [];
          const cArgs = sig.paramTypes.map((pt, i) => javaLit(args[i], pt)).join(", ");
          const exp = javaLit(tc.expected, sig.returnType);
          return `{ Object act = sol.${sig.camelName}(${cArgs}); Object exp = ${exp}; boolean ok = Objects.deepEquals(act, exp); System.out.println("\\n__CAPABL_CASE_${nonce}__" + ${idx} + "__" + (ok ? 1 : 0) + "__1__" + String.valueOf(act)); }`;
        }).join("\n");
        src = `import java.util.*;\n${wrapped}\npublic class Main { public static void main(String[] args) { Solution sol = new Solution(); ${cases} } }`;
      }
      const javaPath = path.join(workDir, `${mainClass}.java`);
      await fs.writeFile(javaPath, src, "utf8");
      comp = spawnSync("javac", ["--release", "21", "-encoding", "UTF-8", javaPath], { cwd: workDir, encoding: "utf8", timeout: COMPILE_TIMEOUT_MS });
      execBin = "java";
      execArgs = ["-Xmx128m", "-XX:+ExitOnOutOfMemoryError", "-cp", workDir, mainClass];
    } else if (language === "go") {
      await fs.writeFile(path.join(workDir, "go.mod"), "module capabl_submission\n\ngo 1.23\n", "utf8");
      const binPath = path.join(workDir, "sol");
      const files = [];
      if (isStdioOnly) {
        const mainPath = path.join(workDir, "main.go");
        await fs.writeFile(mainPath, /^\s*package\s+main\b/m.test(code) ? code : `package main\n\n${code}`, "utf8");
        files.push(mainPath);
      } else {
        if (!sig || !sig.isStaticTyped) return { status: "error", verdict: "Internal Execution Error", results: [], stderr: "Go harness incompatible with dynamic types.", error: "Unsupported signature for Go." };
        const solPath = path.join(workDir, "solution.go");
        const runPath = path.join(workDir, "runner.go");
        await fs.writeFile(solPath, /^\s*package\s+main\b/m.test(code) ? code : `package main\n\n${code}`, "utf8");
        const goFn = toPascalCase(sig.camelName);
        const cases = testCases.map((tc, idx) => {
          const args = Array.isArray(tc.args) ? tc.args : [];
          const cArgs = sig.paramTypes.map((pt, i) => goLit(args[i], pt)).join(", ");
          const exp = goLit(tc.expected, sig.returnType);
          return `{ act := ${goFn}(${cArgs}); exp := ${exp}; ok := reflect.DeepEqual(act, exp); b, _ := json.Marshal(act); oi := 0; if ok { oi = 1 }; fmt.Printf("\\n__CAPABL_CASE_${nonce}__%d__%d__1__%s\\n", ${idx}, oi, string(b)) }`;
        }).join("\n");
        await fs.writeFile(runPath, `package main\nimport ("encoding/json"; "fmt"; "reflect")\nfunc main(){\n${cases}\n}`, "utf8");
        files.push(solPath, runPath);
      }
      comp = spawnSync("go", ["build", "-o", binPath, ...files], {
        cwd: workDir,
        encoding: "utf8",
        timeout: COMPILE_TIMEOUT_MS,
        env: { PATH: "/usr/local/go/bin:/usr/local/bin:/usr/bin:/bin", GOPROXY: "off", CGO_ENABLED: "0", GOCACHE: path.join(workDir, ".gocache"), GOPATH: path.join(workDir, ".gopath"), HOME: workDir },
      });
      execBin = binPath;
    } else if (language === "rust") {
      const rsPath = path.join(workDir, "main.rs");
      const binPath = path.join(workDir, "sol");
      let src = code;
      if (!isStdioOnly) {
        if (!sig || !sig.isStaticTyped) return { status: "error", verdict: "Internal Execution Error", results: [], stderr: "Rust harness incompatible with dynamic types.", error: "Unsupported signature for Rust." };
        const cases = testCases.map((tc, idx) => {
          const args = Array.isArray(tc.args) ? tc.args : [];
          const cArgs = sig.paramTypes.map((pt, i) => rustLit(args[i], pt)).join(", ");
          const exp = rustLit(tc.expected, sig.returnType);
          return `{ let act = ${sig.snakeName}(${cArgs}); let exp = ${exp}; let ok = act == exp; println!("\\n__CAPABL_CASE_${nonce}__${idx}__{}__1__{:?}", if ok { 1 } else { 0 }, act); }`;
        }).join("\n");
        src = `#![allow(dead_code, unused_imports, unused_variables, non_snake_case)]\n${code}\nfn main(){\n${cases}\n}`;
      }
      await fs.writeFile(rsPath, src, "utf8");
      comp = spawnSync("rustc", ["--edition", "2021", "-O", rsPath, "-o", binPath], { cwd: workDir, encoding: "utf8", timeout: COMPILE_TIMEOUT_MS });
      execBin = binPath;
    } else {
      return { status: "error", verdict: "Internal Execution Error", results: [], stdout: "", stderr: `Unsupported runner language: ${language}` };
    }

    if (comp.status !== 0) {
      const msg = sanitizePaths(`${comp.stderr || ""}\n${comp.stdout || ""}`.trim(), workDir) || "Compilation failed.";
      return {
        status: "error",
        verdict: "Compilation Error",
        results: testCases.map((tc) => ({ id: tc.id, name: tc.name, passed: false, error: "Compilation failed", durationMs: 1 })),
        stdout: "",
        stderr: msg,
        compileError: msg,
        error: msg,
      };
    }

    if (isStdioOnly) {
      const results = [];
      const snippets = [];
      let errBuf = "";
      let peakMem = null;
      for (const tc of testCases) {
        const t0 = Date.now();
        const r = runProc(execBin, execArgs, workDir, tc.stdin ?? "", EXEC_TIMEOUT_MS);
        const ms = Math.max(1, Date.now() - t0);
        if (typeof r.memoryKb === "number") peakMem = peakMem === null ? r.memoryKb : Math.max(peakMem, r.memoryKb);
        if (r.stderr) errBuf = `${errBuf}\n${sanitizePaths(r.stderr, workDir)}`.trim().slice(0, 4000);
        if (r.error?.code === "ETIMEDOUT") {
          return { status: "timeout", verdict: "Time Limit Exceeded", results, stderr: errBuf || "Timed out", memoryKb: peakMem, error: "Time Limit Exceeded" };
        }
        if (r.status !== 0 || r.signal) {
          const rt = errBuf || `Exited with status ${r.status || r.signal}`;
          return { status: "error", verdict: "Runtime Error", results, stdout: String(r.stdout || "").slice(0, 2000), stderr: rt, runtimeError: rt, memoryKb: peakMem, error: rt };
        }
        const rawOut = String(r.stdout || "");
        if (snippets.length < 5 && rawOut.trim()) snippets.push(rawOut.trim().slice(0, 1000));
        const actual = normOut(rawOut);
        const expected = normOut(tc.expectedStdout || "");
        results.push({ id: tc.id, name: tc.name, passed: actual === expected, actual, expected, durationMs: ms, memoryKb: r.memoryKb });
      }
      const passedCount = results.filter((x) => x.passed).length;
      const status = passedCount === testCases.length && testCases.length > 0 ? "passed" : "failed";
      return { status, verdict: status === "passed" ? "Accepted" : "Wrong Answer", results, stdout: snippets.join("\n---\n").slice(0, 4000), stderr: errBuf, memoryKb: peakMem };
    }

    const r = runProc(execBin, execArgs, workDir, undefined, EXEC_TIMEOUT_MS);
    if (r.error?.code === "ETIMEDOUT") {
      return { status: "timeout", verdict: "Time Limit Exceeded", results: testCases.map((tc) => ({ id: tc.id, name: tc.name, passed: false, error: "Timed out", durationMs: EXEC_TIMEOUT_MS })), stderr: "Execution timed out", memoryKb: r.memoryKb };
    }
    if (r.status !== 0 || r.signal) {
      const rt = sanitizePaths(r.stderr, workDir) || `Exited with ${r.status || r.signal}`;
      return { status: "error", verdict: "Runtime Error", results: [], stdout: String(r.stdout || "").slice(0, 2000), stderr: rt, runtimeError: rt, memoryKb: r.memoryKb, error: rt };
    }
    const parsed = parseMarkerCases(r.stdout, testCases, nonce);
    const passedCount = parsed.results.filter((x) => x.passed).length;
    const status = passedCount === testCases.length && testCases.length > 0 ? "passed" : "failed";
    return {
      status,
      verdict: status === "passed" ? "Accepted" : "Wrong Answer",
      results: parsed.results,
      stdout: parsed.cleanStdout,
      stderr: sanitizePaths(r.stderr, workDir),
      memoryKb: r.memoryKb,
    };
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, activeJobs }));
    return;
  }

  if (req.method === "GET" && req.url === "/capabilities") {
    if (SECRET && !verifyBearer(req)) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Unauthorized" }));
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(getCapabilitiesPayload()));
    return;
  }

  if (req.method !== "POST") {
    res.writeHead(405).end();
    return;
  }

  if (activeJobs >= MAX_CONCURRENT) {
    res.writeHead(429, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Sandbox worker busy" }));
    return;
  }

  let body = "";
  let tooLarge = false;
  req.on("data", (chunk) => {
    body += chunk;
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
      tooLarge = true;
      req.destroy();
    }
  });

  req.on("end", async () => {
    if (tooLarge) {
      res.writeHead(413).end();
      return;
    }

    if (!verifyRequestAuth(req, body)) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Unauthorized sandbox caller" }));
      return;
    }

    activeJobs += 1;
    try {
      const payload = JSON.parse(body);
      const output = await executeIsolatedJob(payload);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(output));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Invalid sandbox payload" }));
    } finally {
      activeJobs = Math.max(0, activeJobs - 1);
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(JSON.stringify({ service: "capabl-sandbox-runner", port: PORT }));
});

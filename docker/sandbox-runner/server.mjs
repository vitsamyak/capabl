import crypto from "node:crypto";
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

let activeJobs = 0;

function timingSafeCompare(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyRequestAuth(req, rawBody) {
  if (!SECRET) return false;
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ") || !timingSafeCompare(auth.slice(7), SECRET)) {
    return false;
  }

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

async function executeIsolatedJob({ language, code, testCases }) {
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), "capabl-job-"));
  const marker = "__CAPABL_SANDBOX_RESULT__";

  try {
    if (language === "javascript" || language === "typescript") {
      const ext = language === "typescript" ? "ts" : "js";
      const filePath = path.join(workDir, `submission.${ext}`);
      const serialized = JSON.stringify(testCases);
      const script = `
"use strict";
const __CAPABL_BLOCKED = new Set(["net","node:net","http","node:http","https","node:https","tls","node:tls","dns","node:dns","dgram","node:dgram"]);
const Module = require("node:module");
const origLoad = Module._load;
Module._load = function(request, parent, isMain) {
  if (__CAPABL_BLOCKED.has(String(request))) {
    const err = new Error("Network disabled");
    err.code = "ERR_NETWORK_DISABLED";
    throw err;
  }
  return origLoad.call(this, request, parent, isMain);
};
globalThis.fetch = undefined;
globalThis.WebSocket = undefined;
${code}
const __cases = ${serialized};
const __results = [];
for (const tc of __cases) {
  const t0 = Date.now();
  try {
    let actual;
    switch (tc.id) {
      ${testCases.map((tc) => `case ${JSON.stringify(tc.id)}: { actual = (() => { ${tc.expression} })(); break; }`).join("\n")}
      default: throw new Error("Unknown case");
    }
    __results.push({
      id: tc.id,
      name: tc.name,
      passed: JSON.stringify(actual) === JSON.stringify(tc.expected),
      actual: JSON.stringify(actual),
      expected: JSON.stringify(tc.expected),
      durationMs: Math.max(1, Date.now() - t0),
    });
  } catch (err) {
    __results.push({
      id: tc.id,
      name: tc.name,
      passed: false,
      expected: JSON.stringify(tc.expected),
      error: String(err?.message || err).slice(0, 500),
      durationMs: Math.max(1, Date.now() - t0),
    });
  }
}
process.stdout.write(${JSON.stringify(marker)} + JSON.stringify({ results: __results }));
`;
      await fs.writeFile(filePath, script, "utf8");
      const child = spawnSync(
        process.execPath,
        [
          "--permission",
          "--disallow-code-generation-from-strings",
          "--max-old-space-size=64",
          filePath,
        ],
        {
          cwd: workDir,
          encoding: "utf8",
          timeout: EXEC_TIMEOUT_MS,
          killSignal: "SIGKILL",
          maxBuffer: MAX_OUTPUT_BYTES,
          env: { NODE_ENV: "production" },
        }
      );

      if (child.error?.code === "ETIMEDOUT") {
        return {
          status: "timeout",
          results: testCases.map((tc) => ({
            id: tc.id,
            name: tc.name,
            passed: false,
            error: "Timed out (2500ms cap)",
            durationMs: EXEC_TIMEOUT_MS,
          })),
          stderr: "Execution exceeded 2500ms timeout.",
        };
      }

      const out = String(child.stdout || "");
      const idx = out.indexOf(marker);
      if (idx === -1) {
        return {
          status: "error",
          results: [],
          stderr: String(child.stderr || "Runtime error").slice(0, 2000),
        };
      }
      const parsed = JSON.parse(out.slice(idx + marker.length));
      const results = Array.isArray(parsed.results) ? parsed.results : [];
      const passedCount = results.filter((r) => r.passed).length;
      return {
        status: passedCount === testCases.length ? "passed" : "failed",
        results,
        stderr: String(child.stderr || "").slice(0, 2000),
      };
    }

    return {
      status: "error",
      results: [],
      stderr: `Language runtime ${language} adapter requires dedicated container image runner wiring.`,
      error: `Unsupported runner language: ${language}`,
    };
  } finally {
    // Ephemeral cleanup guaranteed after every single execution
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, activeJobs }));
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

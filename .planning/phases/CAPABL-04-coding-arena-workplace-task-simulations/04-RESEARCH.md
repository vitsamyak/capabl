# Phase 4: Coding Arena & Workplace Task Simulations - Research

**Researched:** 2026-12-05
**Domain:** Multi-language isolated code execution sandbox, Monaco Editor IDE arena, AI-assisted rubric & code-quality evaluation, and scenario-based workplace task simulations
**Confidence:** HIGH

## Existing Codebase & Schema Alignment

Inspecting `prisma/schema.prisma`, `src/lib/auth.ts`, `src/lib/ai/extract-skills.ts`, and `src/lib/twin/engine.ts`:
- **Database Models Ready:** `AssessmentChallenge` (`slug`, `title`, `kind`, `difficulty`, `prompt`, `constraints`, `testCases`, `starterCode`) and `Submission` (`userId`, `challengeId`, `language`, `code`, `passedCount`, `totalCount`, `codeQualityScore`, `timeComplexity`, `spaceComplexity`, `aiFeedback`, `status`) already exist and relate cleanly to `User` and `DigitalTwin` activity (`TwinActivityEvent`, `TwinSkill`). **Zero duplicate schema models are required.**
- **Authentication:** `auth()` from `@/lib/auth` guards API routes (`401`), and `src/middleware.ts` already protects `/assessments/:path*` and `/arena/:path*`.
- **Visual System:** `.planning/research/DESIGN.md` + Google Stitch `skilltwin_coding_arena/code.html`, refined with MotionSites technical dark minimalism (`atlas-lab`, `apex-program-accordion`) and React Bits (`CountUp-TS-TW` already installed; evaluate `@monaco-editor/react` for IDE).

## Sandbox Security & Scalability Architecture (`ARENA-02`)

Verified local runtime capabilities (`node v26.12.1`, `docker` not installed locally):
- **Prohibited:** Never use `eval()`, `new Function()`, `vm.runInNewContext()`, or unsandboxed `child_process` inside Next.js API routes.
- **Verified Local Node Permission Isolation:** Tested `node --permission --disallow-code-generation-from-strings --max-old-space-size=64` on Node `v26.12.1`:
  - `fs.readFileSync('/etc/passwd')` -> `ERR_ACCESS_DENIED`
  - `child_process.execSync('id')` -> `ERR_ACCESS_DENIED`
  - `new Function(...)` / `eval(...)` -> `EvalError`
  - Combined with an empty subprocess `env: {}` (zero server secrets forwarded), zero `--allow-*` flags, `2500ms` timeout (`SIGKILL`), `64KB` stdout cap, and global `fetch`/`WebSocket` shadowing in the harness wrapper.
- **Pluggable Multi-Language Adapter (`src/lib/sandbox/runner.ts`):**
  1. **Remote Sandbox Provider (`SANDBOX_API_URL` env):** Piston / Judge0 HTTP adapter supporting `typescript`, `javascript`, `python`, `go` (and easily extensible via a language adapter map).
  2. **Local Isolated Node Permission Runner (`typescript`, `javascript`):** Transpiles TypeScript types safely before spawning `node --permission --disallow-code-generation-from-strings --max-old-space-size=64` with empty `env: {}` and strict timeouts.
  3. **Honest Fallback Guard:** When `SANDBOX_API_URL` is unset and a user requests `python` or `go`, the endpoint returns a clear `sandboxUnavailable` status (`503` / structured message) rather than running unsandboxed local interpreters or fabricating test passes.

## AI Evaluation & Anti-Injection Boundary (`ARENA-03`, `WORK-01`)

- All candidate code (`Coding Arena`) and prose responses (`Workplace Task Simulations`) are treated as **untrusted user input** enclosed in `<untrusted_candidate_submission>` XML tags with closing-tag neutralization (`[redacted-tag]`).
- Outputs from `@google/genai` are validated with strict Zod schemas (`codeQualityScore: 0..100`, `timeComplexity`, `spaceComplexity`, `feedback`, `rubricBreakdown`).
- When `GEMINI_API_KEY` is unset, `src/lib/ai/evaluate-submission.ts` runs transparent deterministic static/rubric analysis and explicitly marks `provider: "deterministic-fallback"` — never masquerading heuristic scoring as Gemini AI output.

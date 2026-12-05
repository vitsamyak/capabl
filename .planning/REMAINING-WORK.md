# CAPABL — Remaining Work & Prioritized Roadmap Before Launch

**Updated:** 2026-12-05

---

## 1. Remaining Human Verification Checkpoints

- **Phase 4 Plan `04-03` (`/assessments` — Workplace Task Simulations Hub):**
  - Automated & live PostgreSQL API checks passed (`tests/workplace-assessments.test.ts` 4/4), and code review of `src/components/assessments/AssessmentsHub.tsx` confirmed CAPABL tokens and layouts.
  - **Still pending:** Manual visual inspection in a live browser (`DevToolsActivePort` was unavailable during this audit) covering `/assessments` tab filtering (`All` / `Coding Arena` / `Workplace Tasks` / `History`), Workplace Simulation submission workflow, Rubric breakdown cards, Submission History accordion, and mobile responsiveness.
  - Gravitas `.gravitas/sessions/phase-04-03/verdict.json` intentionally remains open until manual inspection confirms approval.
  - *(Note: Coding Arena `04-04` Focus Mode & Resizable 3-Panel layout IS approved and closed.)*

---

## 2. Prioritized Pre-Production Engineering Work

### Priority 0 — Critical Security & Execution Isolation (Blockers Before Public Launch)
1. **Deploy Remote Isolated Sandbox (`SANDBOX_API_URL`) + Harden Local Node Fallback:**
   - Stand up isolated container/microVM runner (`--network=none`, cgroups/seccomp) for TS/JS/Python/Go and authenticate calls with a shared Bearer token.
   - Until remote sandbox is active everywhere, also block `require('node:net'/'http'/'https'/'tls'/'dns')` in `src/lib/sandbox/runner.ts` (`buildNodeHarness`).
2. **Add API Rate Limiting:**
   - Apply per-IP / per-user throttling on `/api/auth/register`, `/api/auth/[...nextauth]`, `/api/arena/*`, `/api/interview/*`, and `/api/evidence/resume`.
3. **Configure HTTP Security Headers in `next.config.ts`:**
   - Add CSP (allowing Monaco worker/assets cleanly), `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and HSTS.

### Priority 1 — Functional & Auth Completeness
4. **Implement Server-Backed Password Reset (`/auth` Forgot Password Tab):**
   - Currently `src/app/(auth)/auth/page.tsx:46-51` only displays a static client notice (`"password reset instructions have been queued"`). Wire `VerificationToken` creation, hashed reset token email delivery, and `/auth/reset` confirmation route.
5. **Enforce Login-Time 2FA (`twoFactorEnabled`):**
   - Settings currently persists `twoFactorEnabled` without a TOTP enrollment secret or login challenge in `src/lib/auth.ts`. Add TOTP enrollment QR + challenge before enabling the toggle for end users.
6. **Provision External Credentials & Sync `.env.example`:**
   - Document `SANDBOX_API_URL` and `SANDBOX_API_SECRET` in `.env.example`.
   - Supply production `GEMINI_API_KEY`, `GITHUB_CLIENT_ID`/`SECRET`, `GOOGLE_CLIENT_ID`/`SECRET`.
   - Add AES-256-GCM encryption at rest for stored GitHub `Account.access_token`.

### Priority 2 — Maintenance, Dependencies & Scale
7. **Address `npm audit` Advisories (6 total — 5 high, 1 moderate):**
   - Track non-breaking updates for `prisma`/`@prisma/config` (and transitive `deepmerge-ts`, `effect`, `dompurify`, `monaco-editor`).
8. **Migrate `src/middleware.ts` to Next.js 16 `src/proxy.ts`:**
   - Clears the deprecation warning emitted during `next build`.
9. **Cache Challenge Catalog Boot Seed & Add Composite DB Indexes:**
   - Memoize `ensureChallengesSeeded()` per process (or run via Prisma seed) and add `[userId, createdAt]` indexes on high-volume tables (`Submission`, `InterviewSession`, `TwinActivityEvent`).
10. **Optional CI Headless Browser Suite (Playwright):**
    - Automate Chromium E2E tests covering drag resizing, Focus Mode + `Escape`, Recharts rendering, and `/assessments` workflow in CI.

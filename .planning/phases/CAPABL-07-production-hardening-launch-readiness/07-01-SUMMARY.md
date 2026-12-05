---
phase: CAPABL-07-production-hardening-launch-readiness
plan: 01
status: complete_local_client_pending_hosted_infra
completed_at: "2026-12-05"
requirements: [HARD-01]
---

# Phase 7 Plan 01 Summary — Secure Remote Code Execution Infrastructure

- **Delivered:**
  - Hardened `src/lib/sandbox/runner.ts` (`resolveSandboxExecutionMode`, `signRemoteSandboxPayload`, `SANDBOX_EXECUTION_LIMITS`): production (`NODE_ENV === "production"`) fails closed unconditionally without `SANDBOX_API_URL` + `SANDBOX_API_SECRET`, dev requires explicit `ALLOW_LOCAL_SANDBOX="true"` opt-in, remote payloads enforce Bearer + HMAC-SHA256 signing + Zod schema checks + concurrency bounds, and local dev harness blocks `node:net`/`http`/`https`/`tls`/`dns`/`dgram`.
  - Updated `src/app/api/arena/run/route.ts` to return explicit HTTP `503` when sandbox unavailable.
  - Created hardened reference runner spec `docker/sandbox-runner/{Dockerfile,server.mjs,README.md}` (non-root UID `10001`, `--read-only`, `--cap-drop=ALL`, `--network=none`, `--cpus=0.5`, `--memory=128m`, `--pids-limit=32`, ephemeral cleanup, zero Docker socket exposure).
  - Created `tests/sandbox-remote-security.test.ts` (**5/5** passed) and updated `tests/sandbox-runner.test.ts` (**5/5**) & `tests/arena-api.test.ts` (**4/4**).
- **Explicit Distinction:** Client + Docker runner spec verified locally; live hosted `SANDBOX_API_URL` deployment & probe remain **unverified in production** until external container infrastructure is provisioned.

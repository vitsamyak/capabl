---
phase: CAPABL-04-coding-arena-workplace-task-simulations
plan: "01"
subsystem: sandbox-runner-and-challenge-catalog
tags: [sandbox, node-permission, security, catalog, vitest]
requires: ["03-03"]
provides:
  - Isolated multi-language pluggable sandbox (`runCodeInSandbox`)
  - Seeded coding & workplace `AssessmentChallenge` catalog (`ensureChallengesSeeded`)
  - "`arenaExecuteSchema` and `workplaceSubmitSchema` Zod validation"
affects:
  - src/lib/validation.ts
  - src/lib/sandbox/runner.ts
  - src/lib/assessments/catalog.ts
  - tests/sandbox-runner.test.ts
tech-stack:
  added: []
  patterns: [Node --permission --disallow-code-generation-from-strings isolation, empty subprocess env, remote SANDBOX_API_URL adapter]
key-files:
  created:
    - src/lib/sandbox/runner.ts
    - src/lib/assessments/catalog.ts
    - tests/sandbox-runner.test.ts
  modified:
    - src/lib/validation.ts
metrics:
  completed: "2026-12-05"
  tests_passed: 37
  status: complete
---

# Phase 4 Plan 01: Isolated Code Sandbox & Challenge Catalog Summary

Implemented the pluggable security-isolated sandbox execution engine (`ARENA-02`), idempotent PostgreSQL coding/workplace challenge catalog, and Zod assessment schemas.

## Verification
- `npx tsc --noEmit && npm run lint && npm run test`: exit 0 (`9` test files, `37/37` tests passing including `fs`/`child_process`/`eval`/`env` escape blocking and `2500ms` timeout kill).

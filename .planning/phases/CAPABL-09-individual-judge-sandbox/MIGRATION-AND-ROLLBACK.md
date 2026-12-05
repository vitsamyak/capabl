# Individual Judge Sandbox — Migration & Rollback Plan

## Preservation Policy
- Existing shared demo account (`judge-demo@capabl.demo`, created in Phase 8) is **not** modified or deleted during Phase 9 migration or rollout.
- New individual judge sandboxes use distinct opaque addresses (`judge+<id>@sandbox.capabl.invalid`) paired with a unique SHA-256 `demoWorkspaceHash` and `demoLastActiveAt` timestamp on `User`.
- Existing real user accounts (`isDemo: false`) and active real sessions are completely isolated and unaffected.

## Schema Migration (Additive Only)
- Migration adds two nullable columns on `User`:
  - `demoWorkspaceHash String? @unique`
  - `demoLastActiveAt DateTime?`
- Because both columns are nullable and additive, `prisma migrate deploy` runs with zero table locks/rewrites on existing user rows.

## Rollback Strategy
1. **Immediate Feature Rollback (Zero DB Rollback Needed):** Set `JUDGE_DEMO_ENABLED="false"` to disable all judge demo logins while keeping existing `isDemo: false` accounts running normally.
2. **Data Decommissioning (Only After Verification Window):** Once verified that individual sandboxes work reliably across restarts and resets, remove the legacy shared `judge-demo@capabl.demo` row safely via targeted explicit query (`WHERE email = 'judge-demo@capabl.demo' AND "isDemo" = true AND "demoWorkspaceHash" IS NULL`).

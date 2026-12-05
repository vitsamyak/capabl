# Prisma v7 Migration Note (Deferred Beyond Phase 7)

**Decision:** CAPABL intentionally retains `prisma@^6.19.3` and `@prisma/client@^6.19.3` throughout Phase 7 rather than performing a breaking major upgrade to Prisma 7.x (`prisma@7.10.1+`).

## Audit Breakdown After Phase 7 Safe Patching

- **`dompurify` / `monaco-editor`:** Resolved cleanly via non-breaking `npm audit fix` (`0` runtime advisories remaining on `@monaco-editor/react` / `monaco-editor` / `dompurify`).
- **`@prisma/client@6.19.3` (Runtime ORM):** **0 security advisories.**
- **`prisma@6.19.3` (Dev/Migration CLI):** Reports 4 transitive advisories strictly inside `@prisma/config` -> `deepmerge-ts` (`<8.0.0`) and `effect` (`<=3.22.0`).
  - Neither `prisma` CLI nor `@prisma/config` executes in Next.js serverless routes or handles untrusted user HTTP requests at runtime.
  - Up-versioning `prisma` to `7.10.1` via `npm audit fix --force` introduces breaking Prisma 7 schema/datasource/driver-adapter changes (`prisma.config.ts`, generated client import path migration, engine removal).

## Future Prisma 7 Upgrade Checklist (Separate Post-Launch PR)

1. Pin a dedicated branch (`chore/prisma-v7-upgrade`) with staging PostgreSQL migration verification.
2. Introduce `prisma.config.ts` and move `datasource.url` configuration out of `prisma/schema.prisma` per Prisma 7 specification.
3. Configure `@prisma/adapter-pg` + `pg` connection pooling cleanly in `src/lib/db.ts`.
4. Update Prisma Client imports (`@prisma/client` / configured `output` path) and `prisma-client-js` -> `prisma-client` generator if adopted.
5. Re-verify `npx prisma generate`, `npx prisma migrate deploy`, Vitest database suites (`auth`, `evidence`, `arena`, `interview`, `roadmap`, `rate-limit`), and `next build`.
6. Confirm `npm audit` clears the `@prisma/config` -> `deepmerge-ts` / `effect` CLI advisories cleanly.

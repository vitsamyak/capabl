# CAPABL Multi-Language Coding Arena — Production Deployment & Environment Guide

**Date:** 2026-12-09  
**Applies to:** Coding Arena (`src/lib/sandbox/*`, `docker/sandbox-runner/*`, `/api/arena/*`, `/api/problems/*`)

---

## 1. Environment Variables Reference

| Variable | Required in Prod | Default / Example | Purpose |
|---|---|---|---|
| `SANDBOX_PROVIDER` | Optional | `"capabl-runner"` or `"judge0"` | Selects remote sandbox protocol (`capabl-runner` when `SANDBOX_API_URL` is set; `judge0` when `JUDGE0_API_URL` is set) |
| `SANDBOX_API_URL` | **Yes** (unless Judge0) | `https://sandbox.internal.example.com` | HTTPS endpoint of deployed `docker/sandbox-runner` container |
| `SANDBOX_API_SECRET` | **Yes** (with `SANDBOX_API_URL`) | 32+ byte random hex/base64 secret | Shared secret for Bearer + HMAC-SHA256 request signing (`X-Capabl-Timestamp` + `X-Capabl-Signature`) |
| `JUDGE0_API_URL` | Conditional | `https://judge0.internal.example.com` | Optional Judge0 CE endpoint when `SANDBOX_PROVIDER=judge0` |
| `JUDGE0_API_KEY` | Optional | — | RapidAPI / gateway key if Judge0 uses one |
| `JUDGE0_AUTH_TOKEN` | Optional | — | Judge0 `X-Auth-Token` header for self-hosted authenticated instances |
| `ALLOW_LOCAL_SANDBOX` | **Forbidden** (`"false"`) | `"false"` (dev-only `"true"`) | Enables local dev host compiler execution ONLY when `NODE_ENV !== "production"`; **always ignored in production** |
| `ENCRYPTION_KEY` | **Yes** | 64-char hex (`openssl rand -hex 32`) | AES-256-GCM encryption for OAuth tokens and TOTP secrets |
| `UPSTASH_REDIS_REST_URL` | **Yes** (for `"upstash"`) | `https://...upstash.io` | Distributed sliding-window rate limiter REST endpoint (`@upstash/redis` + `@upstash/ratelimit`; `arenaExec`: 20 req / 300s) |
| `UPSTASH_REDIS_REST_TOKEN` | **Yes** (for `"upstash"`) | — | Upstash Redis REST bearer token (fail-closed in production if unreachable/unset) |
| `RATE_LIMIT_BACKEND` | **Yes** | `"upstash"` or `"postgres"` | Selects `"upstash"` (required Upstash credentials) or explicit `"postgres"` (`RateLimitBucket` fallback) |
| `DATABASE_URL` | **Yes** | `postgresql://...-pooler...?sslmode=require&pgbouncer=true&connection_limit=1` | Pooled PostgreSQL 16+ runtime persistence (Neon PgBouncer) |
| `DIRECT_URL` | **Yes** | `postgresql://...?sslmode=require` | Direct unpooled PostgreSQL connection for `prisma migrate deploy` |
| `AUTH_SECRET` | **Yes** | `openssl rand -base64 32` | Auth.js v5 session signing |
| `AUTH_URL` | **Yes** | `https://app.capabl.example.com` | Canonical origin URL |
| `NEXT_PUBLIC_APP_URL` | **Yes** | `https://app.capabl.example.com` | Public OpenGraph/metadata origin URL |
| `RESEND_API_KEY` | **Yes** | `re_...` | Password reset transactional delivery |
| `EMAIL_FROM` | **Yes** | `CAPABL <no-reply@example.com>` | Verified sender address |

---

## 2. Production Fail-Closed Behavior

In `NODE_ENV === "production"`:
- `resolveSandboxExecutionMode()` **never** allows local subprocess execution, even if `ALLOW_LOCAL_SANDBOX="true"` is mistakenly set.
- `validateEnvironment()` fails startup validation if neither `SANDBOX_API_URL` + `SANDBOX_API_SECRET` nor `JUDGE0_API_URL` is configured.
- If the remote sandbox is unreachable, returns HTTP `>= 500` / `429`, or is unconfigured:
  - `/api/problems/run`, `/api/problems/submit`, `/api/arena/run`, and `/api/arena/submit` return **HTTP `503`** (`code: "SANDBOX_UNAVAILABLE"`).
  - The Coding Arena UI shows an honest service-unavailable notice.
  - Submissions are **never** fabricated or marked `Accepted`, and Digital Twin scores (`TwinSkill`) are **never** updated.

---

## 3. Deploying `docker/sandbox-runner`

```bash
# 1. Build multi-language container (GCC C17, G++ C++20, OpenJDK 21, Python 3, Node 22, tsc, Go, Rust)
docker build -t capabl-sandbox-runner:latest docker/sandbox-runner

# 2. Run with strict isolation flags (zero outbound network, read-only rootfs, unprivileged user, PID/mem/CPU caps)
docker run -d \
  --name capabl-sandbox \
  --read-only \
  --tmpfs /tmp:rw,nosuid,nodev,size=128m \
  --network=none \
  --cap-drop=ALL \
  --security-opt=no-new-privileges:true \
  --user 10001:10001 \
  --cpus="1.0" \
  --memory="256m" \
  --memory-swap="256m" \
  --pids-limit=32 \
  -e SANDBOX_API_SECRET="<replace-with-32-byte-secret>" \
  -p 127.0.0.1:8080:8080 \
  capabl-sandbox-runner:latest
```

### Reverse Proxy / Private Ingress
Terminate TLS (`https://`) at a private VPC load balancer, Cloud Run, Fly private service, or reverse proxy forwarding to `127.0.0.1:8080` so Next.js communicates over HTTPS with `SANDBOX_API_SECRET`.

### Post-Deploy Verification Checklist
1. `GET https://<SANDBOX_API_URL>/health` -> `{ "ok": true, "activeJobs": 0 }`
2. `GET https://<SANDBOX_API_URL>/capabilities` (with `Authorization: Bearer $SANDBOX_API_SECRET`) -> confirm all 8 languages (`c`, `cpp`, `java`, `python`, `javascript`, `typescript`, `go`, `rust`) return `"available": true` with detected compiler/runtime versions.
3. Verify unsigned `POST` returns `401 Unauthorized`.
4. Open `/arena` in production and run a sample test in each of the 8 languages, verifying execution time, memory usage, compilation error reporting, and hidden-test submission persistence.

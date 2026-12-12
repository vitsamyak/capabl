# CAPABL Multi-Language Ephemeral Sandbox Runner (`docker/sandbox-runner`)

This directory defines the hardened containerized execution worker for `SANDBOX_API_URL`, supporting:
- **C** (GCC C17)
- **C++** (GCC C++20)
- **Java** (OpenJDK 21)
- **Python** (CPython 3.12+)
- **JavaScript** (Node.js 22)
- **TypeScript** (`tsc` + Node.js 22)
- **Go** (`go build`, `GOPROXY=off`)
- **Rust** (`rustc` stable)

## Mandatory Production Container Isolation Flags

```bash
docker build -t capabl-sandbox-runner:latest docker/sandbox-runner

docker run -d \
  --name capabl-sandbox \
  --read-only \
  --tmpfs /tmp:rw,nosuid,nodev,size=128m \
  --network=none \
  --cap-drop=ALL \
  --security-opt=no-new-privileges:true \
  --user 10001:10001 \
  --cpus="0.5" \
  --memory="128m" \
  --memory-swap="128m" \
  --pids-limit=32 \
  -e SANDBOX_API_SECRET="<32-byte-secret>" \
  -p 127.0.0.1:8080:8080 \
  capabl-sandbox-runner:latest
```

> **Note on `/tmp` & memory:** `--tmpfs /tmp:rw,nosuid,nodev,size=128m` intentionally omits `noexec` so compiled C, C++, Go, and Rust binaries inside per-job ephemeral directories can execute while retaining `nosuid`, `nodev`, `--read-only` root filesystem, `--cap-drop=ALL`, and `--network=none`. Allocate at least `512m`–`1g` host RAM (`--memory="512m" --memory-swap="512m"` or Fly `shared-cpu-4x`/`8x`) when running concurrent Java/Rust/Go workloads.

## Managed Hosting Options (Outside Vercel)

- **Option A — Fly.io / VM with Docker + Caddy TLS (Strongest Isolation):** Run with `--network=none --read-only --cap-drop=ALL --security-opt=no-new-privileges:true --pids-limit=32 --user 10001:10001` behind private HTTPS reverse proxy (`SANDBOX_API_URL` + `SANDBOX_API_SECRET`).
- **Option B — Google Cloud Run (`Dockerfile`):** Deploy non-root UID `10001` (`1 vCPU`, `1 GiB RAM`, `SANDBOX_MAX_CONCURRENT=4`), **must attach `--vpc-egress=all-traffic` with deny-all outbound internet firewall rule** to block untrusted user network egress cleanly.

## Endpoints

- `GET /health` — Worker liveness and active job count.
- `GET /capabilities` — Probes installed compilers/runtimes (`gcc`, `g++`, `javac`, `python3`, `node`, `tsc`, `go`, `rustc`) and returns verified availability + versions (requires Bearer token when `SANDBOX_API_SECRET` is set).
- `POST /` — Authenticated execution endpoint (`Authorization: Bearer`, `X-Capabl-Timestamp`, `X-Capabl-Signature` HMAC-SHA256).

## Security Guarantees & Deployment Rules

1. **Never** bind or mount `/var/run/docker.sock` inside any sandbox or web container.
2. Disable all outbound network egress (`--network=none` + VPC egress drop; expose behind private internal HTTPS ingress / Cloud Run / Fly / gVisor / Firecracker gateway).
3. Require `SANDBOX_API_SECRET` Bearer + HMAC-SHA256 replay-window headers (`<= 60s` skew).
4. Cleanup ephemeral job workspace (`fs.rm(..., { recursive: true, force: true })`) inside `finally` after every submission.
5. **Verification Boundary:** Production sandbox readiness remains **unverified** until this container (or a Judge0 instance) is deployed behind live HTTPS infrastructure and verified end-to-end.

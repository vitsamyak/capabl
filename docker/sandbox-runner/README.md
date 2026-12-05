# CAPABL Reference Ephemeral Sandbox Runner (`docker/sandbox-runner`)

This directory defines a reference containerized execution worker for `SANDBOX_API_URL`.

## Mandatory Production Container Isolation Flags

```bash
docker run -d \
  --name capabl-sandbox \
  --read-only \
  --tmpfs /tmp:rw,noexec,nosuid,size=32m \
  --network=none \
  --cap-drop=ALL \
  --security-opt=no-new-privileges:true \
  --user 10001:10001 \
  --cpus="0.5" \
  --memory="128m" \
  --memory-swap="128m" \
  --pids-limit=32 \
  -e SANDBOX_API_SECRET="<32-byte-secret>" \
  capabl-sandbox-runner:latest
```

## Security Guarantees & Deployment Rules

1. **Never** bind or mount `/var/run/docker.sock` inside any sandbox container or web container.
2. Disable all outbound network egress (`--network=none` + VPC egress drop; use private internal ingress / Cloud Run / Fly / gVisor / Firecracker gateway).
3. Require `SANDBOX_API_SECRET` Bearer + HMAC-SHA256 replay-window headers (`<= 60s` skew).
4. Cleanup ephemeral job workspace (`fs.rm(..., { recursive: true, force: true })`) inside `finally` after every single submission; recycle ephemeral microVMs/containers cleanly per schedule.
5. **Verification Boundary:** This directory is a reference artifact — production sandbox readiness remains **unverified** until deployed behind live HTTPS infrastructure and probed for outbound socket drop and fork-bomb containment.

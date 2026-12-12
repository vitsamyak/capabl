# Hardened Multi-Language Ephemeral Container Sandbox
FROM node:22-bookworm-slim AS base

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    g++ \
    openjdk-21-jdk-headless \
    python3 \
    golang-go \
    rustc \
    time \
  && rm -rf /var/lib/apt/lists/* \
  && npm install -g typescript@5 \
  && npm cache clean --force \
  && groupadd -g 10001 sandbox \
  && useradd -u 10001 -g 10001 -M -s /usr/sbin/nologin sandbox

WORKDIR /app
COPY server.mjs /app/server.mjs

# Ensure code runs strictly unprivileged without package-write capability
RUN chown -R 10001:10001 /app
USER 10001:10001

ENV NODE_ENV=production
EXPOSE 8080

CMD ["node", "/app/server.mjs"]

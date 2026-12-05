# Hardened Reference Ephemeral Container Sandbox

FROM node:22-alpine AS base

RUN apk add --no-cache python3 go \
  && addgroup -S sandbox -g 10001 \
  && adduser -S -G sandbox -u 10001 -H -s /sbin/nologin sandbox

WORKDIR /app
COPY server.mjs /app/server.mjs

# Ensure code runs strictly unprivileged without shell/package write capability
RUN chown -R 10001:10001 /app
USER 10001:10001

ENV NODE_ENV=production
EXPOSE 8080

CMD ["node", "/app/server.mjs"]

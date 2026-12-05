import { afterEach, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

import {
  decryptSecret,
  encryptSecret,
  isEncryptedSecret,
} from "@/lib/security/crypto";
import {
  buildContentSecurityPolicy,
  buildSecurityHeaders,
  isCspEnforced,
} from "@/lib/security/headers";
import { validateRequestOrigin } from "@/lib/security/request-origin";

const ENV_KEYS = ["NODE_ENV", "ENCRYPTION_KEY", "CSP_ENFORCE", "AUTH_URL"] as const;
const savedEnv: Record<string, string | undefined> = {};

describe("Application security hardening (07-03)", () => {
  beforeEach(() => {
    for (const k of ENV_KEYS) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
  });

  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) {
        delete process.env[k];
      } else {
        (process.env as Record<string, string | undefined>)[k] = savedEnv[k];
      }
    }
  });

  it("encrypts and decrypts OAuth secrets with AES-256-GCM and rejects tampering", () => {
    process.env.ENCRYPTION_KEY =
      "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    const plaintext = "gho_superSecretToken_12345";
    const encrypted = encryptSecret(plaintext);

    expect(isEncryptedSecret(encrypted)).toBe(true);
    expect(encrypted).not.toContain(plaintext);
    expect(decryptSecret(encrypted)).toBe(plaintext);

    // Idempotent encryption on already encrypted values
    expect(encryptSecret(encrypted)).toBe(encrypted);

    // Legacy unencrypted tokens remain readable during transition
    expect(decryptSecret("legacy-plaintext-token")).toBe("legacy-plaintext-token");

    // Auth tag tamper detection
    const parts = encrypted.split(":");
    const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:${parts[3]}:${parts[4].slice(0, -2)}AA`;
    expect(() => decryptSecret(tampered)).toThrow();
  });

  it("requires ENCRYPTION_KEY in production", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    expect(() => encryptSecret("secret")).toThrow("ENCRYPTION_KEY");
  });

  it("self-hosts Monaco assets and emits Report-Only CSP by default without jsDelivr", () => {
    const loaderPath = path.join(
      process.cwd(),
      "public",
      "monaco",
      "vs",
      "loader.js"
    );
    expect(fs.existsSync(loaderPath)).toBe(true);

    const arenaSource = fs.readFileSync(
      path.join(
        process.cwd(),
        "src",
        "components",
        "arena",
        "CodingArenaWorkspace.tsx"
      ),
      "utf8"
    );
    expect(arenaSource).toContain('loader.config({ paths: { vs: "/monaco/vs" } })');

    const csp = buildContentSecurityPolicy();
    expect(csp).not.toContain("cdn.jsdelivr.net");
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).toContain("frame-ancestors 'none'");

    const reportOnlyHeaders = buildSecurityHeaders({});
    expect(isCspEnforced({})).toBe(false);
    expect(
      reportOnlyHeaders.find(
        (h) => h.key === "Content-Security-Policy-Report-Only"
      )?.value
    ).toBe(csp);
    expect(
      reportOnlyHeaders.find((h) => h.key === "X-Frame-Options")?.value
    ).toBe("DENY");
    expect(
      reportOnlyHeaders.find((h) => h.key === "Permissions-Policy")?.value
    ).toContain("microphone=(self)");

    const enforcedHeaders = buildSecurityHeaders({ CSP_ENFORCE: "true" });
    expect(isCspEnforced({ CSP_ENFORCE: "true" })).toBe(true);
    expect(
      enforcedHeaders.find((h) => h.key === "Content-Security-Policy")?.value
    ).toBe(csp);
  });

  it("validates Origin and Referer against Host and AUTH_URL for CSRF defense", () => {
    process.env.AUTH_URL = "https://capabl.example.com";

    const sameHostReq = new Request("https://capabl.example.com/api/settings", {
      method: "PATCH",
      headers: {
        host: "capabl.example.com",
        origin: "https://capabl.example.com",
      },
    });
    expect(validateRequestOrigin(sameHostReq)).toEqual({ valid: true });

    const crossOriginReq = new Request("https://capabl.example.com/api/settings", {
      method: "PATCH",
      headers: {
        host: "capabl.example.com",
        origin: "https://evil.attacker.test",
      },
    });
    expect(validateRequestOrigin(crossOriginReq).valid).toBe(false);

    const crossSiteFetchMetaReq = new Request(
      "https://capabl.example.com/api/settings",
      {
        method: "PATCH",
        headers: {
          "sec-fetch-site": "cross-site",
        },
      }
    );
    expect(validateRequestOrigin(crossSiteFetchMetaReq).valid).toBe(false);
  });
});

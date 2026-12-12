export interface EnvValidationReport {
  valid: boolean;
  environment: string;
  errors: string[];
  warnings: string[];
}

const REQUIRED_PROD_VARS = [
  "DATABASE_URL",
  "AUTH_SECRET",
  "AUTH_URL",
  "ENCRYPTION_KEY",
  "RESEND_API_KEY",
  "EMAIL_FROM",
] as const;

export function validateEnvironment(
  env: Record<string, string | undefined> = process.env
): EnvValidationReport {
  const environment = env.NODE_ENV || "development";
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!env.DATABASE_URL?.trim()) {
    errors.push("DATABASE_URL is required.");
  }

  const dbUrl = env.DATABASE_URL?.trim() || "";
  if (
    environment === "production" &&
    (dbUrl.includes("-pooler") || dbUrl.includes("pgbouncer=true")) &&
    !env.DIRECT_URL?.trim()
  ) {
    errors.push(
      "DIRECT_URL (unpooled PostgreSQL connection) is required in production when using pooled DATABASE_URL."
    );
  }

  if (!env.AUTH_SECRET?.trim() && !env.NEXTAUTH_SECRET?.trim()) {
    if (environment === "production") {
      errors.push("AUTH_SECRET is required in production.");
    } else {
      warnings.push("AUTH_SECRET is not set; set it before deployment.");
    }
  }

  if (environment === "production") {
    for (const key of REQUIRED_PROD_VARS) {
      if (!env[key]?.trim()) {
        errors.push(`Missing required production variable: ${key}`);
      }
    }

    const hasCapablSandbox = Boolean(
      env.SANDBOX_API_URL?.trim() && env.SANDBOX_API_SECRET?.trim()
    );
    const hasJudge0Sandbox = Boolean(env.JUDGE0_API_URL?.trim());
    if (!hasCapablSandbox && !hasJudge0Sandbox) {
      errors.push(
        "Missing required production sandbox configuration: set SANDBOX_API_URL + SANDBOX_API_SECRET (or JUDGE0_API_URL)."
      );
    }

    if (env.ALLOW_LOCAL_SANDBOX === "true") {
      errors.push(
        "ALLOW_LOCAL_SANDBOX=true is strictly forbidden in production."
      );
    }

    const encKey = env.ENCRYPTION_KEY?.trim();
    if (encKey && encKey.length < 32) {
      errors.push(
        "ENCRYPTION_KEY must be at least 32 characters (64 hex chars recommended)."
      );
    }

    const hasUpstash = Boolean(
      env.UPSTASH_REDIS_REST_URL?.trim() && env.UPSTASH_REDIS_REST_TOKEN?.trim()
    );
    const explicitBackend = env.RATE_LIMIT_BACKEND?.trim().toLowerCase();
    if (
      explicitBackend &&
      explicitBackend !== "upstash" &&
      explicitBackend !== "postgres"
    ) {
      errors.push(
        "RATE_LIMIT_BACKEND must be either \"upstash\" or \"postgres\"."
      );
    } else if (explicitBackend === "upstash" && !hasUpstash) {
      errors.push(
        "RATE_LIMIT_BACKEND=upstash requires UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN."
      );
    } else if (!hasUpstash && explicitBackend !== "postgres") {
      errors.push(
        "Configure UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN or explicitly set RATE_LIMIT_BACKEND=postgres in production."
      );
    }

    if (hasUpstash) {
      try {
        const upstashUrl = new URL(env.UPSTASH_REDIS_REST_URL!.trim());
        if (upstashUrl.protocol !== "https:") {
          errors.push("UPSTASH_REDIS_REST_URL must use HTTPS in production.");
        }
      } catch {
        errors.push("UPSTASH_REDIS_REST_URL is not a valid URL.");
      }
    }

    if (env.CSP_ENFORCE !== "true") {
      warnings.push(
        "CSP_ENFORCE is not enabled; Content-Security-Policy-Report-Only mode active."
      );
    }

    if (env.JUDGE_DEMO_ENABLED === "true") {
      warnings.push(
        "JUDGE_DEMO_ENABLED=true is active in production; ensure it is disabled after hackathon evaluation."
      );
    }
  }

  return {
    valid: errors.length === 0,
    environment,
    errors,
    warnings,
  };
}

export function assertProductionEnv(
  env: Record<string, string | undefined> = process.env
): void {
  const report = validateEnvironment(env);
  if (!report.valid && report.environment === "production") {
    throw new Error(
      `Production environment validation failed: ${report.errors.join("; ")}`
    );
  }
}

const REDACTED = "[REDACTED]";
const SENSITIVE_KEY_PATTERN =
  /(password|secret|token|cookie|authorization|apikey|api_key|encryption_key|access_token|refresh_token|id_token|privatekey|passcode|otpauth)/i;

export function scrubSecrets(
  value: unknown,
  seen: WeakSet<object> = new WeakSet()
): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string") {
    return value.replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, `$1${REDACTED}`);
  }

  if (typeof value !== "object") {
    return value;
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: scrubSecrets(value.message, seen),
    };
  }

  if (seen.has(value)) {
    return "[Circular]";
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => scrubSecrets(item, seen));
  }

  const output: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      output[k] = REDACTED;
    } else {
      output[k] = scrubSecrets(v, seen);
    }
  }
  return output;
}

function writeLog(
  level: "info" | "warn" | "error",
  event: string,
  meta?: Record<string, unknown>
) {
  const entry = {
    level,
    timestamp: new Date().toISOString(),
    event,
    ...(meta ? { meta: scrubSecrets(meta) } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export const logger = {
  info: (event: string, meta?: Record<string, unknown>) =>
    writeLog("info", event, meta),
  warn: (event: string, meta?: Record<string, unknown>) =>
    writeLog("warn", event, meta),
  error: (event: string, meta?: Record<string, unknown>) =>
    writeLog("error", event, meta),
};

const REDACTED = "[REDACTED]";

// Keys whose values are never written to logs: password, secret, token, pass and any key ending in "key".
export function isSensitiveKey(name: string): boolean {
  return /password|secret|token/i.test(name) || /key$/i.test(name) || name.toLowerCase() === "pass";
}

// Copies a value for logging. Sensitive keys are replaced at any depth, errors become name and message.
export function redactValue(value: unknown, stack: object[] = []): unknown {
  if (value instanceof Error) return { name: value.name, message: value.message };
  if (value instanceof Date) return value.toISOString();
  if (value === null || typeof value !== "object") return value;
  if (stack.includes(value)) return "[Circular]";
  const nextStack = [...stack, value];
  if (Array.isArray(value)) return value.map((item) => redactValue(item, nextStack));
  const out: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) {
    out[key] = isSensitiveKey(key) ? REDACTED : redactValue(inner, nextStack);
  }
  return out;
}

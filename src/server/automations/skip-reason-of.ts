// The run's skip reason, read from its stored definition (null when there is none).
export function skipReasonOf(definition: unknown): string | null {
  if (!definition || typeof definition !== "object" || Array.isArray(definition)) return null;
  const reason = (definition as { skipReason?: unknown }).skipReason;
  return typeof reason === "string" ? reason : null;
}

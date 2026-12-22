// Reads one step's config from the run's stored definition (the snapshot taken at match time). Null when the position is not in the snapshot.
export function readRunDefinitionStep(definition: unknown, position: number): { config: unknown } | null {
  if (!definition || typeof definition !== "object" || Array.isArray(definition)) return null;
  const steps = (definition as { steps?: unknown }).steps;
  if (!Array.isArray(steps)) return null;
  for (const step of steps) {
    if (step && typeof step === "object" && (step as { position?: unknown }).position === position) return { config: (step as { config?: unknown }).config };
  }
  return null;
}

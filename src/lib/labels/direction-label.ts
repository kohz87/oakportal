const LABELS = new Map<string, string>([
  ["INBOUND", "Inbound"],
  ["OUTBOUND", "Outbound"],
]);

// Readable label for a communication direction key. Unknown keys are shown as they are.
export function directionLabel(direction: string): string {
  return LABELS.get(direction) ?? direction;
}

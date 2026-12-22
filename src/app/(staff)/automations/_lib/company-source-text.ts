// The source text a company field row is saved with, for the kind picked and the value typed in its box.
export function companySourceText(kind: string, value: string): string {
  if (kind === "completedAt") return "event:completedAt";
  if (kind === "envelopeField") return "envelopeField:" + value;
  if (kind === "placeholder") return "placeholder:" + value;
  return "const:" + value;
}

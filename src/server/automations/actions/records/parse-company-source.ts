// Where a company field's new value comes from. Written as text in the step's settings: "const:<text>", "event:completedAt",
// "envelopeField:<label>", "placeholder:<key>" or "answer:<key>".
export type CompanySource =
  | { kind: "const"; text: string }
  | { kind: "completedAt" }
  | { kind: "envelopeField"; label: string }
  | { kind: "placeholder"; key: string }
  | { kind: "answer"; key: string };

// Reads one source text. Null when it is none of the forms above, so the settings can be refused with a plain message.
export function parseCompanySource(text: string): CompanySource | null {
  if (text === "event:completedAt") return { kind: "completedAt" };
  const at = text.indexOf(":");
  if (at <= 0) return null;
  const head = text.slice(0, at);
  const rest = text.slice(at + 1).trim();
  if (rest === "") return null;
  if (head === "const") return { kind: "const", text: rest };
  if (head === "envelopeField") return { kind: "envelopeField", label: rest };
  if (head === "placeholder") return { kind: "placeholder", key: rest };
  if (head === "answer") return { kind: "answer", key: rest };
  return null;
}

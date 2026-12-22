// The hidden form field that carries a company name check's proof for one question (sent by the page after its own check).
export function nameCheckProofInputName(fieldKey: string): string {
  return "name-check-proof:" + fieldKey;
}

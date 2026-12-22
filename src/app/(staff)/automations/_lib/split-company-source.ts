// A company field's saved source, split into the kind to show and the text in its box. It reads the raw text, so a source still
// being typed (an empty value, a space at the end) keeps its kind and its spaces. The server checks it when the automation is turned on.
export function splitCompanySource(source: string): { kind: string; text: string } {
  if (source === "event:completedAt") return { kind: "completedAt", text: "" };
  const at = source.indexOf(":");
  const head = source.slice(0, at);
  if (head === "const" || head === "envelopeField" || head === "placeholder" || head === "answer") return { kind: head, text: source.slice(at + 1) };
  return { kind: "const", text: "" };
}

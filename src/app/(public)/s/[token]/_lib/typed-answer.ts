const PREFIX = "field-";

// The field id and text of an input event from a text answer box; null for anything else (a tick box, the signature).
export function typedAnswer(input: { name: string; type: string; value: string }): { id: string; value: string } | null {
  if (input.type !== "text" || !input.name.startsWith(PREFIX)) return null;
  return { id: input.name.slice(PREFIX.length), value: input.value };
}

export type ParsedJson = { ok: true; value: unknown } | { ok: false };

// Parses the JSON editor text. Invalid text is reported, never thrown.
export function parseExpressionJson(text: string): ParsedJson {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

// Field types that carry content for the reader and take no answer.
const STATIC_TYPES: readonly string[] = ["PARAGRAPH", "HTML", "PAGE_BREAK"];

export function isStaticField(type: string): boolean {
  return STATIC_TYPES.includes(type);
}

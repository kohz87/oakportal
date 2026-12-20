// Puts answer keys in the order of the form's questions. A key the form does not have keeps its place after the others, in the
// order it came. Used for the response table's column list, so it reads the same as the form.
export function orderKeysByForm(keys: readonly string[], formKeys: readonly string[]): string[] {
  const place = new Map(formKeys.map((key, index) => [key, index] as const));
  const known = keys.filter((key) => place.has(key)).sort((a, b) => (place.get(a) ?? 0) - (place.get(b) ?? 0));
  return [...known, ...keys.filter((key) => !place.has(key))];
}

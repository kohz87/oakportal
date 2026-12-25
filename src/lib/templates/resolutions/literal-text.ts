// Typed text that holds no fields, kept that way: a mark between two braces, which prints nothing, stops them from being read as a field.
export function literalText(text: string): string {
  return text.replaceAll("{{", "{\u2060{");
}

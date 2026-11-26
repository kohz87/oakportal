// The text between the first "{" and the last "}", which is the JSON object in a model reply (fences and prose removed).
export function extractJsonObject(text: string): string | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < start) return null;
  return text.slice(start, end + 1);
}

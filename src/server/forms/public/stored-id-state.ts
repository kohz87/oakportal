import type { PublicFormField } from "./public-form-view";

// What a draft holds for each ID number question: a stored ID ({ masked, encrypted }) or the marker left when a wrong
// one was cleared ({ cleared: true }). The page needs only these two facts, never the ID itself.
export function storedIdState(
  fields: readonly PublicFormField[],
  answers: Record<string, unknown>,
): { storedIdKeys: string[]; clearedIdKeys: string[] } {
  const storedIdKeys: string[] = [];
  const clearedIdKeys: string[] = [];
  for (const field of fields) {
    if (!field.isIdNumber) continue;
    const held = answers[field.key];
    if (held === null || typeof held !== "object") continue;
    if (typeof (held as { encrypted?: unknown }).encrypted === "string") storedIdKeys.push(field.key);
    else if ((held as { cleared?: unknown }).cleared === true) clearedIdKeys.push(field.key);
  }
  return { storedIdKeys, clearedIdKeys };
}

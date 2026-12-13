import type { SigningAnswers } from "./signing-model";

const PNG_PREFIX = "data:image/png;base64,";

// Restores the answers saved before a refusal or a reload. Anything unexpected is ignored, so a bad value never reaches the form.
export function answersFromSaved(raw: string | null, base: SigningAnswers): SigningAnswers {
  if (raw === null) return base;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return base;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return base;
  const saved = parsed as Record<string, unknown>;
  const fields = { ...base.fields };
  for (const id of Object.keys(base.fields)) {
    const value = saved["field-" + id];
    if (typeof value === "string") fields[id] = value;
  }
  const signature = typeof saved.signature === "string" && saved.signature.startsWith(PNG_PREFIX) ? saved.signature : base.signature;
  const initials = typeof saved.initials === "string" && saved.initials.startsWith(PNG_PREFIX) ? saved.initials : base.initials;
  return { fields, signature, initials };
}

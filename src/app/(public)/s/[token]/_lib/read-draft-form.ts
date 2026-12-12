import type { DraftImage } from "@/server/esigning/public/read-draft-picture";

const MAX_REVISION = 2147483647;
const FIELD_PREFIX = "field-";

// Reads a draft save post. Null when the revision is not a whole number from 1 up. A picture that is absent is unchanged
// (undefined), an empty one is removed (null), and any other is a new PNG data URL.
export function readDraftForm(form: FormData): { revision: number; fields: Record<string, string>; signature: DraftImage; initials: DraftImage } | null {
  const raw = form.get("revision");
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return null;
  const revision = Number(raw);
  if (revision < 1 || revision > MAX_REVISION) return null;
  const fields: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (key.startsWith(FIELD_PREFIX) && typeof value === "string") fields[key.slice(FIELD_PREFIX.length)] = value;
  }
  const picture = (name: string): DraftImage => {
    const value = form.get(name);
    if (value === null) return undefined;
    return typeof value === "string" && value !== "" ? value : null;
  };
  return { revision, fields, signature: picture("signature"), initials: picture("initials") };
}

import type { PictureFieldIds, SigningAnswers } from "./signing-model";

const PNG_PREFIX = "data:image/png;base64,";

// A copy of answers kept before boxes were signed one at a time has a picture and no "field-<id>" key for any box of that kind.
// Then the picture was meant for every box, so each box of that kind is marked applied. A copy that has any box key is read as it
// is. The input is never changed; when nothing applies the same answers object comes back.
export function markOlderPictures(answers: SigningAnswers, raw: string | null, changed: string[] | null, ids: PictureFieldIds): SigningAnswers {
  let saved: Record<string, unknown>;
  try {
    const parsed: unknown = raw === null ? null : JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return answers;
    saved = parsed as Record<string, unknown>;
  } catch {
    return answers;
  }
  let fields: Record<string, string> | null = null;
  for (const kind of ["signature", "initials"] as const) {
    const boxes = ids[kind];
    const picture = saved[kind];
    if (boxes.length === 0 || boxes.some((id) => "field-" + id in saved)) continue;
    if (typeof picture !== "string" || !picture.startsWith(PNG_PREFIX) || answers[kind] === "") continue;
    if (changed !== null && !changed.includes(kind)) continue;
    fields = { ...(fields ?? answers.fields) };
    for (const id of boxes) fields[id] = "on";
  }
  return fields === null ? answers : { ...answers, fields };
}

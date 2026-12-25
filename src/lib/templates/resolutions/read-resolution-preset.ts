import { z } from "zod";
import { numberCopies } from "./number-copies";
import { resolutionItemSchema, type ResolutionItem, type ResolutionList } from "./resolution-list-schema";

const text = z.string().nullish().transform((value) => value ?? "");
const STORED = z.object({
  subject: text,
  sections: z.array(z.looseObject({ id: text.catch(""), kind: z.string().catch(""), heading: text.catch(""), partialId: text.catch(""), body: z.string().nullish().catch(null), copy: z.number().optional().catch(undefined), on: z.boolean().optional().catch(undefined) }).catch({ id: "", kind: "", heading: "", partialId: "", body: null })),
});
// The clause of one that names none: nothing has this id, so it is told as missing (load-resolution-clauses.ts) until somebody takes it out.
const NO_CLAUSE = "none";

// The resolutions a template starts with (DocumentTemplate.resolutionPreset), or null when it has none. One that cannot be read is kept as a clause that is not there. Oakcloud wrote most of them: {subject, sections}. A
// clause whose text was changed there prints that text, so it is wording of its own here.
export function readResolutionPreset(stored: unknown): ResolutionList | null {
  const parsed = STORED.safeParse(stored);
  if (!parsed.success) return null;
  const taken = new Set<string>();
  const items = parsed.data.sections.map((one, at): ResolutionItem => {
    const id = resolutionItemSchema.options[0].shape.id.safeParse(one.id).success && !taken.has(one.id) ? one.id : "item-" + (at + 1);
    taken.add(id);
    const kept = { id, heading: one.heading.trim(), ...(one.on === false ? { on: false as const } : {}) };
    if (one.kind === "CUSTOM" || (one.kind === "PARTIAL" && typeof one.body === "string")) return { ...kept, kind: "CUSTOM", body: one.body ?? "" };
    return { ...kept, kind: "PARTIAL", partialId: (one.kind === "PARTIAL" && one.partialId.slice(0, 64)) || NO_CLAUSE, ...(one.copy && one.copy >= 2 && one.copy < 100 ? { copy: Math.floor(one.copy) } : {}) };
  });
  const subject = parsed.data.subject.trim();
  return items.length > 0 || subject !== "" ? { subject, items: numberCopies(items) } : null;
}

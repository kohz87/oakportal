import { personFieldLabel } from "./person-field-label";
import type { OakDocPersonField, OakDocPersonFieldSlot } from "./person-field-types";

// The questions of each section of people: the controls found in the file, named and typed by the template's own definitions where it
// has them (otherwise a plain text answer labelled from the key). In the order the file uses them.
export function personFieldsBySection(slots: readonly OakDocPersonFieldSlot[], definitions: ReadonlyMap<string, OakDocPersonField>): Record<string, OakDocPersonField[]> {
  const bySection: Record<string, OakDocPersonField[]> = {};
  for (const slot of slots) {
    const list = (bySection[slot.section] ??= []);
    if (list.some((field) => field.key === slot.key)) continue;
    const defined = definitions.get(slot.section + "|" + slot.key);
    list.push({
      key: slot.key,
      label: defined?.label || personFieldLabel(slot.key),
      type: defined?.type ?? "text",
      required: defined?.required ?? false,
      totalOf: defined?.totalOf ?? null,
      ...(defined?.needed ? { needed: true as const } : {}),
      ...(defined?.corporateOnly || slot.key === "authorised_signatory" ? { corporateOnly: true } : {}),
    });
  }
  return bySection;
}

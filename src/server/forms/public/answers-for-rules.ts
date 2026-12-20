import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { applyUnpostedDefaults } from "./apply-unposted-defaults";
import type { PublicFormField } from "./public-form-view";
import { withFileMarkers } from "./with-file-markers";

// The saved answers as the rules must see them when planning pages: a hidden or read-only question counts with its default (submit
// applies it, so a question that depends on it is not taken for hidden and then demanded), and a question with a stored file counts as
// answered. For planning only; nothing here is stored.
export function answersForRules(fields: readonly PublicFormField[], answers: Record<string, unknown>, fileKeys: readonly string[]): Record<string, unknown> {
  return withFileMarkers(applyUnpostedDefaults(fields, answers, singaporeDayKey(new Date())), fileKeys);
}

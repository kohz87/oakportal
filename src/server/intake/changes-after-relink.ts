import type { Prisma } from "@/generated/prisma/client";
import { asRecord } from "./as-record";
import { readAutoApplyMarks } from "./read-auto-apply-marks";
import { LINK_MARKERS } from "./read-link-marker";
import { withAutoApplyMarks } from "./with-auto-apply-marks";

type Side = keyof typeof LINK_MARKERS;

// What a person's link change does to an item's automation marks. On each side whose link changes: the run no longer owns the link, no
// later step may set it (see linkProposalForAutomation), and what was filled in on the old record is for the person to decide again.
export function changesAfterRelink(
  changes: unknown,
  changed: Record<Side, boolean>,
  fields: readonly { id: string; fieldKey: string }[],
): { changes: Prisma.InputJsonValue; filled: Set<string>; released: Set<string> } {
  const marks = readAutoApplyMarks(changes);
  const onChangedSide = new Set(
    fields.filter((field) => (changed.contact && field.fieldKey.startsWith("contact.")) || (changed.company && field.fieldKey.startsWith("company."))).map((field) => field.id),
  );
  const written = marks.written.filter((id) => !onChangedSide.has(id));
  const claim = marks.claim ? { stepRunId: marks.claim.stepRunId, fieldIds: marks.claim.fieldIds.filter((id) => !onChangedSide.has(id)) } : null;
  const released = new Set([...marks.written, ...(marks.claim?.fieldIds ?? [])].filter((id) => onChangedSide.has(id)));

  const next: Record<string, unknown> = { ...(asRecord(changes) ?? {}) };
  const byPerson: Record<string, unknown> = { ...(asRecord(next.linkChangedByPerson) ?? {}) };
  // Recorded only when the company was already linked by a step, so a contact a person set before that does not count against it.
  if (changed.contact && LINK_MARKERS.company in next) next.contactChangedAfterCompanyLink = true;
  for (const side of ["contact", "company"] as const) {
    if (!changed[side]) continue;
    delete next[LINK_MARKERS[side]];
    byPerson[side] = true;
  }
  if (Object.keys(byPerson).length > 0) next.linkChangedByPerson = byPerson;
  if (!(LINK_MARKERS.contact in next) && !(LINK_MARKERS.company in next)) delete next.linkedByAutomationName;
  return { changes: withAutoApplyMarks(next, { written, claim }), filled: new Set(written), released };
}

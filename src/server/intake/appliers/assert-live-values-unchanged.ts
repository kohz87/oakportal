import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { AppError } from "@/lib/errors";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { loadLiveFieldValues } from "./load-live-field-values";
import { sameLiveValue } from "./same-live-value";

// Intake items from forms, BizFile readings and automations store the value that was on file when they were made or last opened. Items an
// agent made carry no such value, so they are not compared.
const CHECKED_SOURCES = ["FORM", "BIZFILE", "AUTOMATION"];

// Refuses to write fields whose record value changed since the item was made or last opened, so an old item cannot put older
// data over newer data. The message lists the fields in plain words. Fields with no stored current value are skipped.
export async function assertLiveValuesUnchanged(
  ctx: Ctx,
  proposal: ProposalForApply,
  fields: readonly FieldForApply[],
  // Set to read inside the transaction that holds the record's lock and writes it.
  locked?: ScopedTx,
  // True for a write no person approved (an automation's).
  unattended = false,
): Promise<void> {
  if (!proposal.source || !CHECKED_SOURCES.includes(proposal.source)) return;
  const checked = fields.filter((field) => field.currentValue !== undefined);
  if (checked.length === 0) return;
  const live = await loadLiveFieldValues(ctx, proposal, checked.map((field) => field.fieldKey), locked);
  // A record that already holds the incoming value loses nothing by the write (the ID number applier sets the ID type, for one).
  // Not so for a write nobody approved (unattended): a value saved meanwhile is a person's, even if it is the same.
  const changed = checked.filter(
    (field) => field.fieldKey in live && !sameLiveValue(field.currentValue, live[field.fieldKey]) && (unattended || !sameLiveValue(field.incomingValue, live[field.fieldKey])),
  );
  if (changed.length === 0) return;
  const names = changed.map((field) => field.label ?? field.fieldKey).join(", ");
  throw new AppError(
    "Not applied: " + names + " changed on the record after this item was made. Open the item again to see the current values, then apply.",
    "STALE_INTAKE_VALUE",
    409,
  );
}

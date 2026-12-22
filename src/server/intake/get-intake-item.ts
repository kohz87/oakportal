import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { loadCompanyNames } from "./company-names";
import { fallbackIntakeTitle } from "./fallback-intake-title";
import { intakeLinkNeeds } from "./intake-link-needs";
import { intakeKindOf, type IntakeKind } from "./intake-kind";
import { refreshCurrentValues } from "./refresh-current-values";
import { readIntakeFlags } from "./read-intake-flags";
import { readAutoApplyMarks } from "./read-auto-apply-marks";
import { readLinkedAutomationName } from "./read-linked-automation-name";
import { settleStaleAutoClaim } from "./settle-stale-auto-claim";
import { showRecipientFields } from "./show-recipient-fields";
import { resolveResourceApplier } from "./appliers/resolve-resource-applier";
import { proposalIdSchema } from "./schemas";
import { summarizeChanges, type ChangeLine } from "./summarize-changes";

export interface IntakeFieldView {
  id: string;
  fieldKey: string;
  label: string;
  currentValue: unknown;
  incomingValue: unknown;
  decision: "PENDING" | "ACCEPTED" | "REJECTED";
  // Already written by an automation: shown as done, with nothing to decide.
  filledByAutomation: boolean;
}

export interface IntakeItemView {
  id: string;
  kind: IntakeKind;
  title: string;
  sourceName: string;
  linkedByAutomation: string | null;
  resource: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "APPLIED" | "PARTIAL";
  createdAt: Date;
  companyName: string | null;
  contactName: string | null;
  needsCompany: boolean;
  needsContact: boolean;
  note: string | null;
  flags: string[];
  fields: IntakeFieldView[];
  summary: ChangeLine[];
  canApprove: boolean;
}

// One intake item with its field rows. ID numbers in the field values and the summary are masked (S••••567A), so the screen
// and the Score payload built from it never carry one; the stored proposal is not changed and the appliers read it directly.
// The title and source name (they can hold a file name) are masked too. Agent proposals without fields are shown read-only with their summary.
export async function getIntakeItem(ctx: Ctx, input: unknown): Promise<IntakeItemView | null> {
  const { proposalId } = parseOrThrow(proposalIdSchema, input);
  await requirePermission(ctx, "intake", "read");
  const scoped = getScopedDb(ctx);
  try {
    await settleStaleAutoClaim(ctx, proposalId);
  } catch (err) {
    // A restore holds the workspace read-only: show the item as it is and settle it on a later open.
    if (!(err instanceof ConflictError)) throw err;
  }
  const row = await scoped.proposal.findFirst({ where: { id: proposalId } });
  if (!row) return null;
  const [loaded, names, contact] = await Promise.all([
    scoped.proposalField.findMany({
      where: { proposalId },
      orderBy: { id: "asc" },
      select: { id: true, fieldKey: true, label: true, currentValue: true, incomingValue: true, decision: true },
    }),
    loadCompanyNames(ctx, row.companyId ? [row.companyId] : []),
    row.contactId
      ? scoped.contact.findFirst({ where: { id: row.contactId }, select: { fullName: true } })
      : Promise.resolve(null),
  ]);
  const fields = await refreshCurrentValues(ctx, row, loaded);
  const needs = intakeLinkNeeds(fields);
  const written = new Set(readAutoApplyMarks(row.changes).written);
  return {
    id: row.id,
    kind: intakeKindOf(row),
    title: maskIdText(row.title ?? fallbackIntakeTitle(row.resource)),
    sourceName: maskIdText(row.sourceName),
    // An item an automation made already names it in its source.
    linkedByAutomation: row.source === "AUTOMATION" ? null : readLinkedAutomationName(row.changes),
    resource: row.resource,
    status: row.status,
    createdAt: row.createdAt,
    companyName: row.companyId ? (names.get(row.companyId) ?? null) : null,
    contactName: contact?.fullName ?? null,
    needsCompany: needs.company,
    needsContact: needs.contact,
    note: row.note === null ? null : maskIdJson(row.note),
    flags: maskIdJson(readIntakeFlags(row.changes)),
    fields: maskIdJson(await showRecipientFields(ctx, row.companyId, fields)).map((field) => ({ ...field, filledByAutomation: written.has(field.id) })),
    summary: fields.length === 0 ? maskIdJson(summarizeChanges(row.changes)) : [],
    canApprove: fields.length === 0 && resolveResourceApplier(row.resource) !== null,
  };
}

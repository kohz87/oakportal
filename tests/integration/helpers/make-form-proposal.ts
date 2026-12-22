import { db } from "@/lib/db/client";

// An intake item made by the form at submit, with the given field rows (current values as they were when the item was made).
export async function makeFormProposal(
  workspaceId: string,
  submissionId: string,
  input: {
    companyId?: string | null;
    contactId?: string | null;
    rows: { fieldKey: string; label: string; currentValue: unknown; incomingValue: unknown }[];
  },
) {
  const proposal = await db.proposal.create({
    data: {
      workspaceId,
      source: "FORM",
      sourceName: "ZZ Harbourline onboarding",
      resource: "forms",
      changes: { flags: [] },
      sourceKind: "FORM",
      title: "Response from ZZ UX TEST Mei Ling Tan",
      sourceRef: submissionId,
      companyId: input.companyId ?? null,
      contactId: input.contactId ?? null,
    },
  });
  for (const row of input.rows) {
    await db.proposalField.create({
      data: {
        workspaceId,
        proposalId: proposal.id,
        fieldKey: row.fieldKey,
        label: row.label,
        currentValue: row.currentValue === null ? undefined : (row.currentValue as object),
        incomingValue: row.incomingValue as object,
      },
    });
  }
  return proposal;
}

import type { ScopedTx } from "@/lib/db/scoped-types";
import { toInputJson } from "@/server/forms/to-input-json";
import { toJsonOrDbNull } from "@/server/forms/to-json-or-db-null";
import type { ProposalFieldRow } from "@/server/forms/to-proposal-field-rows";
import { idForEffect } from "../../run/id-for-effect";

// Writes a step's field rows inside the caller's transaction. Each row's id comes from the effect key and its field key, and a row that
// is already there is skipped, so a retry adds nothing twice.
export async function createFieldRowsInTx(
  tx: ScopedTx,
  input: { workspaceId: string; proposalId: string; effectKey: string; rows: readonly ProposalFieldRow[] },
): Promise<void> {
  if (input.rows.length === 0) return;
  await tx.proposalField.createMany({
    data: input.rows.map((row) => ({
      id: idForEffect(input.effectKey, "field:" + row.fieldKey),
      workspaceId: input.workspaceId,
      proposalId: input.proposalId,
      fieldKey: row.fieldKey,
      label: row.label,
      currentValue: toJsonOrDbNull(row.currentValue),
      incomingValue: toInputJson(row.incomingValue),
    })),
    skipDuplicates: true,
  });
}

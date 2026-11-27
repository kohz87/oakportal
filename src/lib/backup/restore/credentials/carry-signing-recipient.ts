import { isoOf } from "./iso-of";
import { setColumn } from "./set-column";
import type { CarryRows } from "./credential-types";

// E-signing links. A signer that exists now keeps the live link hash (null when the link was voided, declined or the signer
// removed), the live access code, a removal or decline, and the higher session version (so old sessions stay ended). A signer that
// does not exist now comes back with no link and no code; sending the envelope again makes a fresh link.
export const carrySigningRecipient: CarryRows = (rows, live) => {
  let carried = 0;
  let voided = 0;
  for (const row of rows) {
    const now = live.get(String(row.id));
    if (!now) {
      let changed = setColumn(row, "accessTokenHash", null);
      changed = setColumn(row, "accessTokenEncrypted", null) || changed;
      changed = setColumn(row, "accessCodeHash", null) || changed;
      changed = setColumn(row, "accessCodeExpiresAt", null) || changed;
      if (changed) voided += 1;
      continue;
    }
    let changed = setColumn(row, "accessTokenHash", now.accessTokenHash);
    changed = setColumn(row, "accessCodeHash", now.accessCodeHash) || changed;
    changed = setColumn(row, "accessCodeExpiresAt", isoOf(now.accessCodeExpiresAt)) || changed;
    changed = setColumn(row, "accessCodeAttempts", now.accessCodeAttempts) || changed;
    const rowVersion = typeof row.sessionVersion === "number" ? row.sessionVersion : 1;
    changed = setColumn(row, "sessionVersion", Math.max(rowVersion, Number(now.sessionVersion ?? 1))) || changed;
    if (now.removedAt) {
      changed = setColumn(row, "removedAt", isoOf(now.removedAt)) || changed;
      changed = setColumn(row, "email", now.email) || changed;
    }
    if (now.declinedAt) {
      changed = setColumn(row, "declinedAt", isoOf(now.declinedAt)) || changed;
      changed = setColumn(row, "declineReason", now.declineReason) || changed;
      changed = setColumn(row, "status", now.status) || changed;
    }
    if (changed) carried += 1;
  }
  return { carried, voided };
};

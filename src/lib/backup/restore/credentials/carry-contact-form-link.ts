import { earlierIso } from "./earlier-iso";
import { isoOf } from "./iso-of";
import { setColumn } from "./set-column";
import type { CarryRows } from "./credential-types";

// Personal form links. A link that exists now keeps its live hash, unlinked state and the earlier expiry. A link that does not
// exist now comes back expired and unlinked (by the person restoring), so it cannot be used.
export const carryContactFormLink: CarryRows = (rows, live, nowIso, userId) => {
  let carried = 0;
  let voided = 0;
  for (const row of rows) {
    const now = live.get(String(row.id));
    if (!now) {
      let changed = setColumn(row, "expiresAt", earlierIso(isoOf(row.expiresAt), nowIso));
      if (!row.unlinkedAt) {
        setColumn(row, "unlinkedAt", nowIso);
        setColumn(row, "unlinkedById", userId);
        changed = true;
      }
      if (changed) voided += 1;
      continue;
    }
    let changed = setColumn(row, "tokenHash", now.tokenHash);
    if (now.unlinkedAt) {
      changed = setColumn(row, "unlinkedAt", isoOf(now.unlinkedAt)) || changed;
      changed = setColumn(row, "unlinkedById", now.unlinkedById) || changed;
    }
    changed = setColumn(row, "expiresAt", earlierIso(isoOf(row.expiresAt), isoOf(now.expiresAt))) || changed;
    if (changed) carried += 1;
  }
  return { carried, voided };
};

import { earlierIso } from "./earlier-iso";
import { isoOf } from "./iso-of";
import { setColumn } from "./set-column";
import type { CarryRows } from "./credential-types";

// Document request links. A request that exists now keeps its live link hash, cancelled state and expiry (a link replaced or
// cancelled since the backup stays that way). A request that does not exist now comes back with its link expired.
export const carryClientRequest: CarryRows = (rows, live, nowIso) => {
  let carried = 0;
  let voided = 0;
  for (const row of rows) {
    const now = live.get(String(row.id));
    if (!now) {
      if (setColumn(row, "expiresAt", earlierIso(isoOf(row.expiresAt), nowIso))) voided += 1;
      continue;
    }
    let changed = setColumn(row, "publicTokenHash", now.publicTokenHash);
    if (now.cancelledAt) {
      changed = setColumn(row, "cancelledAt", isoOf(now.cancelledAt)) || changed;
      changed = setColumn(row, "status", now.status) || changed;
    }
    changed = setColumn(row, "expiresAt", earlierIso(isoOf(row.expiresAt), isoOf(now.expiresAt))) || changed;
    if (changed) carried += 1;
  }
  return { carried, voided };
};

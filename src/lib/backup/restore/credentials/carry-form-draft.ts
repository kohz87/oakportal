import { earlierIso } from "./earlier-iso";
import { isoOf } from "./iso-of";
import { setColumn } from "./set-column";
import type { CarryRows } from "./credential-types";

// Form resume links. A draft that exists now keeps its live link hash and the earlier expiry; one that does not comes back expired.
export const carryFormDraft: CarryRows = (rows, live, nowIso) => {
  let carried = 0;
  let voided = 0;
  for (const row of rows) {
    const now = live.get(String(row.id));
    if (!now) {
      if (setColumn(row, "expiresAt", earlierIso(isoOf(row.expiresAt), nowIso))) voided += 1;
      continue;
    }
    const changed = setColumn(row, "draftTokenHash", now.draftTokenHash);
    const expiry = setColumn(row, "expiresAt", earlierIso(isoOf(row.expiresAt), isoOf(now.expiresAt)));
    if (changed || expiry) carried += 1;
  }
  return { carried, voided };
};

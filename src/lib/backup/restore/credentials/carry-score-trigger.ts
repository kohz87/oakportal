import { setColumn } from "./set-column";
import type { CarryRows } from "./credential-types";

// Score trigger URLs and their secrets. One that exists now keeps its live URL, secret and switch. One that does not exist now
// comes back switched off.
export const carryScoreTrigger: CarryRows = (rows, live) => {
  let carried = 0;
  let voided = 0;
  for (const row of rows) {
    const now = live.get(String(row.id));
    if (!now) {
      if (setColumn(row, "enabled", false)) voided += 1;
      continue;
    }
    let changed = setColumn(row, "triggerUrl", now.triggerUrl);
    changed = setColumn(row, "secretEncrypted", now.secretEncrypted) || changed;
    changed = setColumn(row, "enabled", now.enabled) || changed;
    if (changed) carried += 1;
  }
  return { carried, voided };
};

import { setColumn } from "./set-column";
import type { CarryRows } from "./credential-types";

// Connectors. One that exists now keeps its live secret (configEncrypted) and status, so a rotated key is not undone. One that
// does not exist now comes back DISABLED, because its key may have been rotated out; enable it again on purpose.
export const carryConnector: CarryRows = (rows, live) => {
  let carried = 0;
  let voided = 0;
  for (const row of rows) {
    const now = live.get(String(row.id));
    if (!now) {
      if (setColumn(row, "status", "DISABLED")) voided += 1;
      continue;
    }
    const secret = setColumn(row, "configEncrypted", now.configEncrypted);
    const status = setColumn(row, "status", now.status);
    if (secret || status) carried += 1;
  }
  return { carried, voided };
};

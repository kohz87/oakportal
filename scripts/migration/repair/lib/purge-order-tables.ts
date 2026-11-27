import { purgeClearableColumn } from "./purge-clearable-column";
import type { PurgeFk } from "./purge-types";

export interface PurgeOrder {
  // Tables in the order their rows can be deleted: a table comes before every table it points at.
  order: string[];
  // Foreign keys that point in a circle (or at the same table). Their nullable column is cleared first.
  breaks: PurgeFk[];
}

// Orders the member tables by their foreign keys. A circle is broken by clearing a nullable column first (the known
// ones are DeadlineRule.currentVersionId and the parent links of Document, DocumentComment and ChartOfAccount). A circle with
// no nullable column stops the plan, because there would be no safe delete order.
export function orderPurgeTables(members: string[], fks: PurgeFk[]): PurgeOrder {
  const memberSet = new Set(members);
  const breaks: PurgeFk[] = [];
  let live: PurgeFk[] = [];
  for (const fk of fks) {
    if (!memberSet.has(fk.table) || !memberSet.has(fk.refTable)) continue;
    if (fk.table === fk.refTable) {
      if (purgeClearableColumn(fk) === null) throw new Error("A table points at itself with no column that may be empty: " + fk.table);
      breaks.push(fk);
    } else live.push(fk);
  }
  const remaining = new Set(members);
  const order: string[] = [];
  while (remaining.size > 0) {
    const ready = [...remaining].filter((t) => !live.some((fk) => fk.refTable === t && remaining.has(fk.table))).sort();
    if (ready.length > 0) {
      for (const t of ready) {
        order.push(t);
        remaining.delete(t);
      }
      live = live.filter((fk) => remaining.has(fk.table) && remaining.has(fk.refTable));
      continue;
    }
    const cut = live.find((fk) => purgeClearableColumn(fk) !== null);
    if (cut === undefined) throw new Error("Tables point at each other with no column that may be empty: " + [...remaining].sort().join(", "));
    breaks.push(cut);
    live = live.filter((fk) => fk !== cut);
  }
  return { order, breaks };
}


import { db } from "../../../src/lib/db/client";
import type { ScopedTx } from "../../../src/lib/db/scoped-types";
import type { CopyRows } from "./read-copy";

type Row = { key: string; at: string; gone: string | null };

// Refuses when a template or section of the workspace is not in the copy just as it is now, or the copy has one that is not here. tx is the change's own transaction, which holds them
// still; without one (a dry run) it only looks.
export async function assertCopyIsNow(tx: ScopedTx | null, workspaceId: string, copy: CopyRows): Promise<void> {
  const rows = await (tx ?? db).$queryRaw<Row[]>`
    SELECT 'DocumentTemplate ' || "id" AS "key", "updatedAt"::text AS "at", "deletedAt"::text AS "gone" FROM "DocumentTemplate" WHERE "workspaceId" = ${workspaceId}
    UNION ALL SELECT 'TemplatePartial ' || "id", "updatedAt"::text, "deletedAt"::text FROM "TemplatePartial" WHERE "workspaceId" = ${workspaceId}`;
  const other = rows.filter((row) => copy.get(row.key) !== row.at + "|" + row.gone).length;
  if (other > 0 || rows.length !== copy.size) throw new Error("Refused, nothing was changed: the templates or sections have changed since the copy was made. Make a new one.");
}

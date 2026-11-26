import type { MigrationContext } from "../context/types";
import type { SourceRow } from "../engine/types";
import { letterheadImageKey } from "./letterhead-image-key";

const FIELDS = [
  ["headerImageUrl", "headerImageKey"],
  ["footerImageUrl", "footerImageKey"],
  ["logoUrl", "logoKey"],
] as const;

// Works out the stored-file key behind each letterhead image address. An address that is not a local file is left out and reported.
export function shapeLetterheadRows(rows: SourceRow[], ctx: MigrationContext): SourceRow[] {
  return rows.map((row) => {
    const shaped: SourceRow = { ...row };
    for (const [urlField, keyField] of FIELDS) {
      const url = row[urlField];
      const key = letterheadImageKey(url);
      shaped[keyField] = key;
      shaped[keyField + "Name"] = key === null ? null : key.split("/").pop();
      if (typeof url === "string" && url.trim() !== "" && key === null) {
        ctx.warnings.push({ module: "setup", table: "WorkspaceLetterhead", sourceId: String(row.id), message: urlField + " is not a file Oakcloud stored; image left out" });
      }
    }
    return shaped;
  });
}

// Whether the ticked documents can start one envelope: at least one, all finalised, all of one company. Returns the sentence to show, or null when they can.
export interface SigningSelectionRow {
  title: string;
  status: string;
  companyId: string | null;
  companyName: string;
}

export function checkSigningSelection(rows: readonly SigningSelectionRow[]): string | null {
  if (rows.length === 0) return "Choose at least one document.";
  const notFinalised = rows.filter((row) => row.status !== "FINALIZED");
  if (notFinalised.length > 0) {
    const named = notFinalised.map((row) => '"' + row.title + '" (' + (row.status === "ARCHIVED" ? "archived" : "draft") + ")");
    return "Only finalized documents can be sent. These are not: " + named.join(", ") + ".";
  }
  const groups = new Map<string, string>();
  for (const row of rows) {
    const key = row.companyId ?? "";
    if (!groups.has(key)) groups.set(key, row.companyId === null ? "no company" : row.companyName);
  }
  if (groups.size > 1) {
    return "An envelope is for one company. These belong to: " + [...groups.values()].join(", ") + ".";
  }
  return null;
}

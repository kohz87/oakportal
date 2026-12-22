export interface OrderQuestion {
  id: string;
  key: string;
  label: string | null;
  type: string;
  inputType: string | null;
  validation: unknown;
  condition: unknown;
  position: number;
}

// Puts each lost question after the nearest question above it in the backup that is on the form now (first, when none is).
// The backup's numbers are not used: Oakportal renumbers a form when a question moves, so only the neighbours still mean something.
// `scrambled` is true when the questions that stayed are no longer in the order of the backup.
export function orderFormQuestions(
  backup: readonly OrderQuestion[],
  survivors: readonly OrderQuestion[],
  lost: readonly OrderQuestion[],
): { ordered: OrderQuestion[]; scrambled: boolean } {
  const byPosition = (a: OrderQuestion, b: OrderQuestion): number => a.position - b.position || a.id.localeCompare(b.id);
  const backupOrder = [...backup].sort(byPosition);
  const ordered = [...survivors].sort(byPosition);
  const inBackup = new Set(backupOrder.map((q) => q.id));
  const scrambled = ordered.filter((q) => inBackup.has(q.id)).map((q) => q.id).join() !== backupOrder.filter((q) => ordered.some((o) => o.id === q.id)).map((q) => q.id).join();
  const place = (row: OrderQuestion): void => {
    const at = backupOrder.findIndex((q) => q.id === row.id);
    let anchor: OrderQuestion | null = null;
    for (let i = at - 1; i >= 0 && anchor === null; i -= 1) anchor = ordered.find((q) => q.id === backupOrder[i].id) ?? null;
    ordered.splice(anchor === null ? 0 : ordered.indexOf(anchor) + 1, 0, row);
  };
  for (const row of [...lost].sort((a, b) => backupOrder.findIndex((q) => q.id === a.id) - backupOrder.findIndex((q) => q.id === b.id))) place(row);
  return { ordered, scrambled };
}

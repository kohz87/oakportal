import type { RestoreReport } from "./restore-dropped-types";

// Plain lines for the screen. Questions are named (form, question, key: form settings; a skipped one by form id and key); notes are
// counts only. Rows that go on a form or contact in the recycle bin are told apart from the added ones.
export function restoreDroppedFormat(report: RestoreReport): string[] {
  const lines = [(report.dryRun ? "Preview for " : "Repair of ") + report.workspaceSlug + (report.dryRun ? " (nothing is written)" : "")];
  for (const t of report.tables) {
    const what = t.table === "FormField" ? "questions linked to a list" : "notes on a contact";
    const added = report.dryRun ? "would be added" : "added";
    lines.push(`${what}: ${t.considered} in the backup, ${t.restore - t.onDeleted} ${added}, ${t.alreadyThere} already there${t.table === "FormField" ? `, ${t.keyInUse} left alone because the form already has a question with that key` : ""}`);
    if (t.onDeleted > 0) lines.push(`  ${t.onDeleted} ${added} to a deleted record (the ${t.table === "FormField" ? "form" : "contact"} is in the recycle bin, so staff do not see them until it is restored)`);
    for (const p of t.placed) lines.push(`  ${report.dryRun ? "would add" : "added"}${p.onDeleted ? " to a deleted record" : ""}: "${p.label}" (${p.key}${p.required ? ", required" : ""}) on "${p.form}" (${p.status.toLowerCase()}), ${p.follows === null ? "as the first question" : 'after "' + p.follows + '"'}`);
    for (const s of t.skipped) lines.push(`  skipped: form ${s.formId}, question key ${s.key}: ${s.why}`);
    for (const w of t.renamed) lines.push(`  check: form ${w.formId}, question key ${w.key} names the key ${w.missing}, which is not on the form`);
    for (const r of t.refused) lines.push(`  not added: "${r.label}" (${r.key}) on "${r.form}": ${r.why}`);
    if (t.checkOrder.length > 0) lines.push("  check the order of: " + t.checkOrder.map((x) => '"' + x + '"').join(", ") + " (their questions are no longer in the order of the backup)");
    if (t.missingParent > 0) lines.push(`  not added: ${t.missingParent} whose ${t.table === "FormField" ? "form" : "contact"} is no longer in Oakportal`);
    for (const [reason, n] of Object.entries(t.cannot)) lines.push(`  not added: ${n} (${reason})`);
    if (t.required > 0) lines.push(`  ${t.required} of the added questions are required: people with a draft in progress will be asked them`);
  }
  if (report.audit === "written") lines.push("An audit entry was written.");
  if (report.audit === "nothing-to-add") lines.push("Nothing to add.");
  if (report.dryRun) lines.push("To add them, run again with --yes after taking a backup of the database.");
  return lines;
}

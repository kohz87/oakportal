// What the Remove file button says when it is done: the report is mentioned only when the import has one.
export function removedFileMessage(row: { dryRunReport: unknown; finalReport: unknown }): string {
  return row.dryRunReport || row.finalReport ? "File removed. The report is kept." : "File removed.";
}

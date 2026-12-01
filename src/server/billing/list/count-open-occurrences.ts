// How many rows still wait to be billed. Billed, waived and cancelled rows are not counted, so a count on screen
// matches the open amount beside it.
export function countOpenOccurrences(rows: readonly { status: string }[]): number {
  return rows.filter((row) => row.status === "OPEN").length;
}

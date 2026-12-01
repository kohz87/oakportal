// A deadline whose date still needs checking: its filing status is to be confirmed, or its financial period is provisional.
// Every deadline count, badge and filter uses this one reading.
export function deadlineNeedsCheck(row: { filingStatusUnconfirmed?: boolean | null; periodProvisional?: boolean | null }): boolean {
  return row.filingStatusUnconfirmed === true || row.periodProvisional === true;
}

// The next step on a deadline, in plain words: check its financial period, record whether it was filed, confirm that the client or an
// outside firm filed it, or file it. The flags count only when they are true; the checks run in this order.
export type DeadlineNextActionKind = "check_period" | "record_status" | "monitor_external" | "file";

export interface DeadlineNextAction {
  kind: DeadlineNextActionKind;
  label: string;
  hint: string;
  /** How a count of such deadlines reads after the number. No ":" or ";": the roster pill and tooltip split on them. */
  tally: string;
}

export interface DeadlineNextActionInput {
  periodProvisional?: boolean | null;
  filingStatusUnconfirmed?: boolean | null;
  filingResponsibility?: string | null;
}

export function deadlineNextAction(row: DeadlineNextActionInput): DeadlineNextAction {
  if (row.periodProvisional === true) {
    return { kind: "check_period", label: "Check the financial period", tally: "to check the financial period", hint: "Check the financial period first. Open the deadline to reach it." };
  }
  if (row.filingStatusUnconfirmed === true) {
    return { kind: "record_status", label: "Record or waive", tally: "to record or waive", hint: "Nobody has recorded whether this was filed. Record the filing, or waive the deadline." };
  }
  if (row.filingResponsibility === "CLIENT") {
    return { kind: "monitor_external", label: "Confirm filed", tally: "to confirm filed", hint: "The client files this deadline. Once it is filed, confirm it with a note or a file." };
  }
  if (row.filingResponsibility === "EXTERNAL_PROVIDER") {
    return { kind: "monitor_external", label: "Confirm filed", tally: "to confirm filed", hint: "An outside firm files this deadline. Once it is filed, confirm it with a note or a file." };
  }
  return { kind: "file", label: "Record filing", tally: "to file", hint: "File it, then mark the deadline done so it drops off this page." };
}

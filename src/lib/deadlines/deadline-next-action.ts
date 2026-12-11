// The next step on a deadline, in plain words: check its financial period, record whether it was filed, note that the client or an
// outside firm files it, or file it. The flags count only when they are true; the checks run in this order.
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
    return { kind: "monitor_external", label: "The client files this", tally: "filed by the client", hint: "The client files this deadline." };
  }
  if (row.filingResponsibility === "EXTERNAL_PROVIDER") {
    return { kind: "monitor_external", label: "An outside firm files this", tally: "filed by an outside firm", hint: "An outside firm files this deadline." };
  }
  return { kind: "file", label: "Record filing", tally: "to file", hint: "File it, then mark the deadline done so it drops off this page." };
}

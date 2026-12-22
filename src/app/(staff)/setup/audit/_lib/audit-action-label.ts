// The short label of an audit action key for the Action pill ("Sign-in", "Updated", "Created", "Sent"). The raw key stays in
// the row's title and the detail drawer.
const LABELS: Record<string, string> = {
  SIGN_IN: "Sign-in",
  SIGN_IN_FAILED: "Failed sign-in",
  SIGN_OUT: "Sign-out",
  MICROSOFT_ACCOUNT_LINKED: "Linked",
  MICROSOFT_ACCOUNT_UNLINKED: "Unlinked",
  SWITCH_WORKSPACE: "Switched",
  VIEW: "Viewed",
  READ: "Viewed",
  UPDATE: "Updated",
  CORRECTED: "Corrected",
  PROPOSAL_CREATED: "Proposal",
  PROPOSAL_APPROVED: "Approved",
  MCP_TOOL_CALLED: "Tool call",
  PASSWORD_CHANGED: "Password",
  PASSWORD_RESET: "Password",
  PASSWORD_RESET_REQUESTED: "Password",
  PASSWORD_HASH_UPGRADED: "Password",
  BACKUP_DOWNLOADED: "Downloaded",
  BIN_PURGED: "Purged",
  USER_INVITED: "Invited",
  USER_ADDED: "Created",
  USER_SUSPENDED: "Suspended",
  USER_REACTIVATED: "Reactivated",
  REMINDER_SENT: "Sent",
  ASK_SCORE_SENT: "Sent",
  SCORE_CONNECTED: "Connected",
  SCORE_DISCONNECTED: "Disconnected",
  // Staff were shown the link; whether it was copied is not known.
  ESIGNING_LINK_COPIED: "Shown",
  AUTOMATION_STEP_FAILED: "Automation step needs a person",
  AUTOMATION_PAUSED: "Automation paused",
  AUTOMATION_CREATED: "Automation created",
  AUTOMATION_SAVED: "Automation changed",
  AUTOMATION_ENABLED: "Automation turned on",
  AUTOMATION_ARCHIVED: "Automation archived",
  AUTOMATION_STEP_RETRIED: "Step tried again",
  AUTOMATION_COMPANY_CHOSEN: "Company chosen for a step",
  AUTOMATION_STEP_DISMISSED: "Step dismissed",
  AUTOMATION_AI_REVIEW_RERUN: "AI review run again",
  AUTOMATION_EVENT_SKIPPED: "Automation event skipped",
  FORM_AI_REVIEW: "AI review written",
};

// Word-ending patterns, tried in order, for the keys the table does not list.
const SUFFIXES: readonly [RegExp, string][] = [
  [/(^|_)(?:FAILED)$/, "Failed"],
  [/(^|_)(?:ASSIGNED|UNASSIGNED)$/, "Assigned"],
  [/(^|_)(?:FINALISED|FINALIZED)$/, "Finalised"],
  [/(^|_)(?:DEFAULTED)$/, "Created"],
  [/(^|_)(?:CREATED|ADDED|GENERATED)$/, "Created"],
  [/(^|_)(?:UPDATED|SAVED|SET|CHANGED|RENAMED|MAPPED|CORRECTED|DECIDED|REORDERED)$/, "Updated"],
  [/(^|_)(?:ARCHIVED)$/, "Archived"],
  [/(^|_)(?:DELETED|REMOVED|DETACHED)$/, "Removed"],
  [/(^|_)(?:RESTORED|UNARCHIVED)$/, "Restored"],
  [/(^|_)(?:SENT|RESENT)$/, "Sent"],
  [/(^|_)(?:VOIDED)$/, "Voided"],
  [/(^|_)(?:SIGNED)$/, "Signed"],
  [/(^|_)(?:DECLINED|REJECTED)$/, "Declined"],
  [/(^|_)(?:EXPIRED)$/, "Expired"],
  [/(^|_)(?:APPLIED|ACCEPTED|ACCEPTED_ALL|APPROVED)$/, "Approved"],
  [/(^|_)(?:PUBLISHED)$/, "Published"],
  [/(^|_)(?:LINKED|ATTACHED)$/, "Linked"],
  [/(^|_)(?:IMPORTED)$/, "Imported"],
];

export function auditActionLabel(action: string): string {
  const known = LABELS[action];
  if (known) return known;
  for (const [pattern, label] of SUFFIXES) if (pattern.test(action)) return label;
  const word = action.split("_").pop() ?? action;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

const LABELS: Record<string, string> = {
  "cleanup-auth": "Clearing old sign-in records",
  "document-request-reminders": "Document request reminders",
  "esigning-reminders": "Signing reminders",
  "esigning-expiry": "Signing expiry and retries",
  "deadlines-reconcile": "Deadline updates",
  "billing-reconcile": "Billing and coverage updates",
  "forms-cleanup": "Form draft clean-up",
  "acra-sync": "ACRA records sync",
  "bin-purge": "Bin clean-up",
  "task-stages-advance": "Task stage updates",
  "workspace-backups": "Scheduled backups",
  "mailbox-sync": "Shared mailbox to Communication",
  "firm-calendar-sync": "Firm calendar updates",
  "screening-runs": "Sentroweb checks",
  "automations-run": "Automations",
};

// A plain-English name for a job; an unknown job shows its own name.
export function jobLabel(name: string): string {
  return LABELS[name] ?? name;
}

import type { MailStatus } from "@/lib/mail/mail-status";

export interface SystemNotice {
  id: "mail-outbox" | "mail-invalid" | "scheduler-off" | "jobs-failed" | "jobs-late" | "backups" | "backup-files";
  title: string;
  text: string;
}

// The plain-words notices for an Admin: mail that is not really sent and a scheduler that is off.
export function buildSystemNotices(state: { mailMode: MailStatus; schedulerOn: boolean }): SystemNotice[] {
  const notices: SystemNotice[] = [];
  if (state.mailMode === "outbox") {
    notices.push({
      id: "mail-outbox",
      title: "Email is not being sent",
      text: "Signing requests, document requests, invites and password resets are saved on this machine and show as sent, but nothing is emailed. To send real email, turn on \"Send email\" in the Microsoft 365 connector in Setup, or add the email connector and ask whoever runs the server to switch email sending on.",
    });
  } else if (state.mailMode === "invalid") {
    notices.push({
      id: "mail-invalid",
      title: "Email sending is set up wrongly",
      text: "Until this is fixed, no email can be sent. Ask whoever runs the server to check the email sending setting.",
    });
  }
  if (!state.schedulerOn) {
    notices.push({
      id: "scheduler-off",
      title: "The scheduler is off",
      text: "Reminders, signing expiry, retries, billing and deadline updates and scheduled backups do not run on their own. Ask whoever runs the server to switch the scheduler on and restart it.",
    });
  }
  return notices;
}

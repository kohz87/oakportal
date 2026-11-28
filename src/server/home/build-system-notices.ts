import type { MailStatus } from "@/lib/mail/mail-status";

export interface SystemNotice {
  id: "mail-outbox" | "mail-invalid" | "scheduler-off" | "jobs-failed" | "jobs-late";
  title: string;
  text: string;
}

// The plain-words notices for an Admin: mail that is not really sent and a scheduler that is off.
export function buildSystemNotices(state: { mailMode: MailStatus; schedulerOn: boolean }): SystemNotice[] {
  const notices: SystemNotice[] = [];
  if (state.mailMode === "outbox") {
    notices.push({
      id: "mail-outbox",
      title: "Mail is in outbox mode",
      text: "Signing requests, document requests, invites and password resets are saved in the outbox and show as sent, but nothing leaves this machine. Set MAIL_MODE=smtp and add the email connector to send real mail.",
    });
  } else if (state.mailMode === "invalid") {
    notices.push({
      id: "mail-invalid",
      title: "Mail mode is not valid",
      text: "MAIL_MODE must be outbox or smtp. Until it is fixed, mail cannot be sent.",
    });
  }
  if (!state.schedulerOn) {
    notices.push({
      id: "scheduler-off",
      title: "The scheduler is off",
      text: "No reminders, signing expiry or retries, billing and deadline updates or scheduled backups run on their own. Set SCHEDULER_ENABLED=true and restart the server to switch it on.",
    });
  }
  return notices;
}

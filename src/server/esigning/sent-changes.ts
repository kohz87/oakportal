import { EXPIRY_CHANGED } from "./public/load-reminder-history";

// The metadata.change of a CORRECTED event written after an envelope was sent, and the plain words each one is shown with.
export const REMINDERS_CHANGED = "reminders_changed";

export const SENT_CHANGE_LABELS: Readonly<Record<string, string>> = {
  unlocked: "Signer unlocked",
  email: "Signer email corrected",
  [EXPIRY_CHANGED]: "Expiry date changed",
  [REMINDERS_CHANGED]: "Reminder settings changed",
};

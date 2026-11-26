const LABELS = new Map<string, string>([
  ["EMAIL_CHANNEL", "Email"],
  ["PORTAL_MESSAGE_CHANNEL", "Portal message"],
  ["SMS_CHANNEL", "SMS"],
  ["CALL", "Call"],
  ["MEETING", "Meeting"],
  ["NOTE", "Note"],
]);

// Readable label for a communication channel key. Unknown keys are shown as they are.
export function channelLabel(channel: string): string {
  return LABELS.get(channel) ?? channel;
}

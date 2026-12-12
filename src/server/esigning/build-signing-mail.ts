import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";

export interface SigningMailInput {
  title: string;
  recipientName: string;
  subject: string | null;
  message: string | null;
  link: string;
  expiresAt: Date | null;
}

// The email a signer gets with their link. The link is the only secret in it, so the text says not to forward it.
export function buildSigningMail(input: SigningMailInput): { subject: string; text: string } {
  const lines = [
    "Hello " + input.recipientName + ",",
    "",
    input.message ?? "Please review and sign " + input.title + ".",
    "",
    "Review and sign here: " + input.link,
  ];
  if (input.expiresAt) lines.push("", "This link expires on " + formatDateTimeSgt(input.expiresAt) + ".");
  lines.push("", "Please do not forward this link. It is for you only.");
  return { subject: input.subject ?? "Please sign: " + input.title, text: lines.join("\n") };
}

import { formatDate } from "@/lib/time/format";

export interface CompletionMailInput {
  title: string;
  certificateId: string;
  recipientName: string | null;
  links: { label: string; url: string }[];
  checkUrl: string | null;
  linksExpireAt: Date | null;
  /** Who sent the envelope, for wording that tells the reader whom to ask. */
  senderName?: string | null;
  /** True when no download links could be made because no public address is set up. */
  linksUnavailable?: boolean;
}

// The completion notice. Small on purpose: links to time-limited downloads instead of attached PDFs.
export function buildCompletionMail(input: CompletionMailInput): { subject: string; text: string } {
  const lines = [(input.recipientName ? "Hello " + input.recipientName + ",\n\n" : "") + "The document " + input.title + " is now fully signed."];
  if (input.links.length > 0) {
    const until = input.linksExpireAt ? " (the links work until " + formatDate(input.linksExpireAt) + ")" : "";
    lines.push("Download your copies" + until + ":\n" + input.links.map((l) => "- " + l.label + ": " + l.url).join("\n"));
  }
  lines.push("Certificate ID: " + input.certificateId + (input.checkUrl ? "\nCheck it here: " + input.checkUrl : ""));
  return { subject: "Completed: " + input.title, text: lines.join("\n\n") };
}

import type { CompletionCopy } from "@/server/esigning/public/plan-completion-copies";
import type { EnvelopeView } from "./envelope-types";
import { pdfCountText } from "./pdf-count-text";
import { plannedCompletionCopies } from "./planned-completion-copies";

type RecipientLinesInput = Pick<EnvelopeView, "recipients" | "documents" | "completionCopyEmails" | "notifySignersOnCompletion" | "copyCcOnCompletion" | "sender">;

// One line per person about what they get when everyone has signed, as the envelope's settings say: the signed PDFs each
// may see and the certificate, attached. mailOff: email is not set up here, so nobody who would be mailed gets one.
export function completionRecipientLines(envelope: RecipientLinesInput, mailOff = false): { name: string; text: string }[] {
  const plan = plannedCompletionCopies(envelope);
  const copyFor = (email: string | null): CompletionCopy | undefined =>
    email ? plan.find((copy) => copy.email.toLowerCase() === email.trim().toLowerCase()) : undefined;
  const textFor = (copy: CompletionCopy): string =>
    copy.documentIds.length === 0
      ? "Email with the certificate of completion attached; no signed PDFs."
      : "Email with " + pdfCountText(copy.documentIds.length) + " and the certificate of completion attached.";
  const rows: { name: string; text: string }[] = [];
  const seen = new Set<string>();
  for (const recipient of envelope.recipients) {
    const key = recipient.email?.trim().toLowerCase() ?? "";
    if (key) seen.add(key);
    const copy = copyFor(recipient.email);
    let text = "Nothing.";
    // By the planned mail, not this row: an address that is both a signer and a copy gets one mail.
    if (copy) text = textFor(copy);
    rows.push({ name: recipient.name, text });
  }
  for (const email of envelope.completionCopyEmails) {
    const key = email.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const copy = copyFor(email);
    rows.push({ name: email.trim(), text: copy ? textFor(copy) : "Nothing." });
  }
  return mailOff ? rows.map((row) => (row.text === "Nothing." ? row : { name: row.name, text: "No email: email is not set up here." })) : rows;
}

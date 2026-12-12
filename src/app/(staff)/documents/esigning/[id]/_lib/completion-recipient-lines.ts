import type { CompletionCopy } from "@/server/esigning/public/plan-completion-copies";
import type { EnvelopeView } from "./envelope-types";
import { pdfCountText } from "./pdf-count-text";
import { plannedCompletionCopies } from "./planned-completion-copies";

type RecipientLinesInput = Pick<EnvelopeView, "recipients" | "documents" | "completionCopyEmails" | "notifySignersOnCompletion" | "copyCcOnCompletion" | "attachCertificate">;

// One line per person about what they get when everyone has signed, as the envelope's settings say. Signers get links and
// optionally the certificate; CC recipients and extra addresses get the check page, never the certificate. mailOff: email is not set
// up here, so nobody who would be mailed gets one.
export function completionRecipientLines(envelope: RecipientLinesInput, linksOn: boolean, mailOff = false): { name: string; text: string }[] {
  const plan = plannedCompletionCopies(envelope);
  const copyFor = (email: string | null): CompletionCopy | undefined =>
    email ? plan.find((copy) => copy.email.toLowerCase() === email.trim().toLowerCase()) : undefined;
  const signerText = (copy: CompletionCopy): string => {
    if (!linksOn) return "Email with the certificate ID, no links.";
    if (copy.documentIds.length === 0) return envelope.attachCertificate ? "Email with a link to the certificate of completion; no signed PDFs." : "Email with no signed PDFs (no certificate link).";
    return "Email with links to " + pdfCountText(copy.documentIds.length) + (envelope.attachCertificate ? " and the certificate of completion." : " (no certificate link).");
  };
  const copyText = (copy: CompletionCopy): string => {
    if (!linksOn) return "Email with the certificate ID, no links.";
    if (copy.documentIds.length === 0) return "Email with the certificate check page; no signed PDFs and no certificate.";
    return "Email with links to " + pdfCountText(copy.documentIds.length) + " and the certificate check page; no certificate.";
  };
  const rows: { name: string; text: string }[] = [];
  const seen = new Set<string>();
  for (const recipient of envelope.recipients) {
    const key = recipient.email?.trim().toLowerCase() ?? "";
    if (key) seen.add(key);
    const copy = copyFor(recipient.email);
    let text = "Nothing.";
    // By the planned mail, not this row's type: an address that is both a signer and a copy gets one mail.
    if (copy) text = copy.isSigner ? signerText(copy) : copyText(copy);
    rows.push({ name: recipient.name, text });
  }
  for (const email of envelope.completionCopyEmails) {
    const key = email.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const copy = copyFor(email);
    rows.push({ name: email.trim(), text: copy ? copyText(copy) : "Nothing." });
  }
  return mailOff ? rows.map((row) => (row.text === "Nothing." ? row : { name: row.name, text: "No email: email is not set up here." })) : rows;
}

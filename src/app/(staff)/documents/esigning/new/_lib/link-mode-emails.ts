// The emails that still go out when staff share the links themselves, as the settings say. Only the true ones are listed.
export function linkModeEmails(input: {
  access: "link" | "code";
  notifySignersOnCompletion: boolean;
  copyCcOnCompletion: boolean;
  signerEmails: string[];
  ccCount: number;
  /** You have an address the completion copy can be mailed to. */
  senderMailed: boolean;
}): string[] {
  const lines: string[] = [];
  if (input.access === "code") lines.push("One-time codes, when a signer opens their link.");
  if (input.notifySignersOnCompletion && input.signerEmails.some((email) => email.trim() !== "")) {
    lines.push("Signed copies to signers with an email address, when everyone has signed.");
  }
  if (input.copyCcOnCompletion && input.ccCount > 0) lines.push("A copy to people in CC, when everyone has signed.");
  if (input.senderMailed) lines.push("A copy to you, when everyone has signed.");
  return lines;
}

// What a signers-only document is called wherever its real name must not be shown (the public certificate page and the
// certificate PDF that every signer receives). Numbered in the envelope's document order.
export function restrictedDocumentLabel(position: number): string {
  return "Restricted document " + position + " (signers of that document only)";
}

// The generated document behind an envelope document, as it stands now.
export type GeneratedSourceState = { status: string; deletedAt: Date | null; pdfSha256: string | null } | null;

// Why an envelope document made from a generated document cannot be sent as it stands, in words that say what to do, or null when signers
// would get exactly the PDF that was added: the document is final, not in the bin, and its PDF still has the fingerprint taken then.
// The status alone is not enough: a document changed and finalised again is final with another PDF, which signers could not open.
export function signedSourceProblem(fileName: string, originalHash: string, source: GeneratedSourceState): string | null {
  if (!source || source.deletedAt) return fileName + " is in the recycle bin. Restore it, or take it out of this envelope.";
  if (source.status === "ARCHIVED") return fileName + " is archived. Unarchive it before sending, or take it out of this envelope.";
  if (source.status !== "FINALIZED") return fileName + " is a draft again. Finalise it before sending. If its text has changed, take it out of this envelope and add it again.";
  if (source.pdfSha256 !== originalHash) return fileName + " was changed after it was added. Take it out of this envelope, add it again and place its fields.";
  return null;
}

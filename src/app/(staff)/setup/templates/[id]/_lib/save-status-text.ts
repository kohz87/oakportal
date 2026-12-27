export interface SaveStatus {
  pending: boolean;
  /** Something to publish. */
  unpublished: boolean;
  /** The published version. */
  version: number;
  /** The published version has nothing in it, as a new template. */
  empty?: boolean;
  /** Something to look at after a publish that worked. */
  note?: string;
}

// The line beside Publish: which version is published, or which one publishing makes.
export function saveStatusText({ pending, unpublished, version, empty = false, note }: SaveStatus): string {
  if (pending) return "Publishing…";
  if (unpublished) return "Not published yet. Publishing makes version " + (version + 1) + ".";
  if (empty) return "Nothing is published yet, so this template is not offered for documents. Add a section, then press Publish.";
  return "Version " + version + " is published. " + (note ?? "Documents already made never change.");
}

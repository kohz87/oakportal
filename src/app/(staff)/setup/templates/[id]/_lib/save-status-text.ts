export interface SaveStatus {
  pending: boolean;
  /** Something to publish. */
  unpublished: boolean;
  /** The published version. */
  version: number;
  /** Something to look at after a publish that worked. */
  note?: string;
}

// The line beside Publish: which version is published, or which one publishing makes.
export function saveStatusText({ pending, unpublished, version, note }: SaveStatus): string {
  if (pending) return "Publishing…";
  if (unpublished) return "Not published yet. Publishing makes version " + (version + 1) + ".";
  return "Version " + version + " is published. " + (note ?? "Documents already made never change.");
}

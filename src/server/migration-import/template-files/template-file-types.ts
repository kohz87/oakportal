// One Word file a template or partial points at, as its contentJson records it. size is null for a pinned partial (a pin records no size).
// documentId is set for a generated document's Word file: it may only be restored into that document's own folder.
export type TemplateAssetRef = { storageKey: string; sha256: string; size: number | null; documentId?: string };

// The counts of a restore: the Word files of templates and partials, and the Word files of generated documents.
export type WordFileCounts = { templates: TemplateFileCounts; generated: TemplateFileCounts };

// What happened to one referenced file. present: already in storage and the same as the record. differs: already in storage but not the
// same as the record (left as it is). tooLarge: the backup has it but it is over the size limit.
export type TemplateAssetOutcome = "copied" | "present" | "differs" | "missing" | "tooLarge" | "mismatch" | "refused";

// Counts for a set of files. found is the number of different files referenced; the other counts add up to found.
export type TemplateFileCounts = {
  found: number;
  copied: number;
  present: number;
  differs: number;
  missing: number;
  tooLarge: number;
  mismatch: number;
  refused: number;
};

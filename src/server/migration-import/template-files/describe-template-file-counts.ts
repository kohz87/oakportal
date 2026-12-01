import type { TemplateFileCounts } from "./template-file-types";

// One plain-English sentence for a run's counts; counts of zero are left out. verb is "restored" after a restore, "copied" after an
// import, "would be copied" in a preview. label starts the sentence ("Template files" unless told otherwise).
export function describeTemplateFileCounts(counts: TemplateFileCounts, verb: string, label = "Template files", where = "the template folders"): string {
  if (counts.found === 0) return label + ": none are used.";
  const parts: Array<[number, string]> = [
    [counts.copied, verb],
    [counts.present, "already there"],
    [counts.differs, "already there but different from their record (left as they are)"],
    [counts.missing, "not in the backup"],
    [counts.tooLarge, "too large to read"],
    [counts.mismatch, "not copied because they did not match their record"],
    [counts.refused, "refused because the record points outside " + where],
  ];
  const detail = parts.filter(([n]) => n > 0).map(([n, text]) => n + " " + text);
  return label + ": " + counts.found + " used (" + detail.join(", ") + ").";
}

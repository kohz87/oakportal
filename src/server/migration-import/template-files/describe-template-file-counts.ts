import type { TemplateFileCounts } from "./template-file-types";

// One plain-English sentence for a run's counts; counts of zero are left out. verb is "restored" after a restore, "copied" after an
// import, "would be copied" in a preview.
export function describeTemplateFileCounts(counts: TemplateFileCounts, verb: string): string {
  if (counts.found === 0) return "Template files: none are used.";
  const parts: Array<[number, string]> = [
    [counts.copied, verb],
    [counts.present, "already there"],
    [counts.differs, "already there but different from their record (left as they are)"],
    [counts.missing, "not in the backup"],
    [counts.tooLarge, "too large to read"],
    [counts.mismatch, "not copied because they did not match their record"],
    [counts.refused, "refused because the record points outside the template folders"],
  ];
  const detail = parts.filter(([n]) => n > 0).map(([n, text]) => n + " " + text);
  return "Template files: " + counts.found + " used (" + detail.join(", ") + ").";
}

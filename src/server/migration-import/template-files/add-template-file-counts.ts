import type { TemplateFileCounts } from "./template-file-types";

// The sum of two sets of counts.
export function addTemplateFileCounts(a: TemplateFileCounts, b: TemplateFileCounts): TemplateFileCounts {
  return {
    found: a.found + b.found,
    copied: a.copied + b.copied,
    present: a.present + b.present,
    differs: a.differs + b.differs,
    missing: a.missing + b.missing,
    tooLarge: a.tooLarge + b.tooLarge,
    mismatch: a.mismatch + b.mismatch,
    refused: a.refused + b.refused,
  };
}

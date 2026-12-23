// Raise it whenever comparing the prints would find something else for the same Word file and the same converted template: a result of another version is not believed, whether it is older or newer
// (scripts/migration/convert-word/print-problems.ts). Also when what prints a document changes in a way that moves lines.
// 1: every result from before the version was kept with it.
// 2: what prints only on a condition is printed too, and lines more than half a point thicker or thinner differ.
export const COMPARISON_VERSION = 2;

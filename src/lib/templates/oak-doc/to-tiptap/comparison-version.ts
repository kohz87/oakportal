// Raise it whenever comparing the prints would find something else for the same Word file and the same converted template: a result of another version is not believed, whether it is older or newer
// (scripts/migration/convert-word/print-problems.ts). Also when what prints a document changes in a way that moves lines.
// 1: every result from before the version was kept with it.
// 2: what prints only on a condition is printed too, and lines more than half a point thicker or thinner differ.
// 3: details of people are left out as well as empty, a document only one of the two refuses is told, and underlined spaces are never dropped.
// 4: a line to sign on is compared too, a word too long for its place no longer makes the whole document smaller, and rows of a table part over two pages as in Word.
// 5: only a long word without room in its column goes on in the next line, a table in a clause is as wide as its room when the page is too wide, and a field Word leaves standing is never filled with nothing.
export const COMPARISON_VERSION = 5;

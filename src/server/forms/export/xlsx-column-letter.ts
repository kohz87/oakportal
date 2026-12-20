// The spreadsheet column letters for a 0-based column index: 0 is A, 25 is Z, 26 is AA, 51 is AZ, 52 is BA.
export function xlsxColumnLetter(index: number): string {
  let n = index + 1;
  let letters = "";
  while (n > 0) {
    const rest = (n - 1) % 26;
    letters = String.fromCharCode(65 + rest) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

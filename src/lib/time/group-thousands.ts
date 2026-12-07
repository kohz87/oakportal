// Digits grouped in threes from the right. Text is grouped as it is, so a long amount keeps every digit.
export function groupThousands(n: number | string): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

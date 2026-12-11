// The label of a billing table's foot row: "Total" when the rows shown are everything the filters match, otherwise it says what the
// total covers (this page of a longer list, or the first lines of a list too long to load whole). leftOut says the rows include
// waived or cancelled lines, which the total does not count.
export function billingTotalsLabel(shown: number, loaded: number, matching: number, leftOut = false): string {
  const covers = shown < loaded ? "Total on this page" : loaded < matching ? "Total of the first " + loaded + " lines" : "Total";
  return leftOut ? covers + ", without waived and cancelled" : covers;
}

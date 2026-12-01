// The label of a billing table's foot row: "Total" when the rows shown are everything the filters match, otherwise it says what the
// total covers (this page of a longer list, or the first lines of a list too long to load whole).
export function billingTotalsLabel(shown: number, loaded: number, matching: number): string {
  if (loaded < matching) return shown < loaded ? "Total on this page" : "Total of the first " + loaded + " lines";
  return shown < loaded ? "Total on this page" : "Total";
}

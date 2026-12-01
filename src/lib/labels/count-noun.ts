// "1 document", "2 documents": the count with its noun in the right form. The plural is the noun plus "s" unless one is given
// ("history entry" gives "history entries" when passed as the third argument).
export function countNoun(count: number, singular: string, plural: string = singular + "s"): string {
  return count + " " + (count === 1 ? singular : plural);
}

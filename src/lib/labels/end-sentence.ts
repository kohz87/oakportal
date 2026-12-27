// A sentence that ends in a name, with its full stop: "Pte. Ltd." has one already.
export function endSentence(text: string): string {
  return /[.!?…]$/.test(text) ? text : text + ".";
}

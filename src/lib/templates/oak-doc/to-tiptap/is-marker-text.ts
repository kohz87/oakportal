// True for what a Word signature marker shows only to be seen in Word: nothing, a line, or "[Signature: Client]". It is no wording of the letter.
export function isMarkerText(text: string): boolean {
  return /^[\s_.…]*(?:\[signature[^\]]*\][\s_.…]*)?$/i.test(text);
}

// Whether a colour of a PDF (#rrggbb) prints as black: Oakportal's text is a very dark grey, Word's is black.
export function isDarkColour(colour: string): boolean {
  const parts = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(colour);
  return parts !== null && parts.slice(1).every((part) => parseInt(part, 16) <= 0x33);
}

// Trims a typed answer, turns the line breaks a browser posts (two characters each) into one, and caps its length. The browser counts a
// line break as one character, so the length checked here is the length the person saw.
export function clipAnswer(value: string, max: number): string {
  return value.replace(/\r\n?/g, "\n").trim().slice(0, max);
}

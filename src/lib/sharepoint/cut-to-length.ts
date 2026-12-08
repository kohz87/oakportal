// The text cut to at most max UTF-16 characters without splitting a character that takes two (an emoji): a lone half would make the name unusable.
export function cutToLength(text: string, max: number): string {
  let out = "";
  for (const character of text) {
    if (out.length + character.length > max) break;
    out += character;
  }
  return out;
}

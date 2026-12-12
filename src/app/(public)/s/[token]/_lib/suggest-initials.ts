// The starting text for the initials pad: the first letter or digit of each word or hyphen-separated part of the
// signer's name, upper-cased, at most four. Only a suggestion: the signer can change it before signing.
export function suggestInitials(name: string): string {
  const letters: string[] = [];
  for (const part of name.split(/[\s-]+/u)) {
    const first = /[\p{L}\p{N}]/u.exec(part)?.[0];
    if (first) letters.push(first.toUpperCase());
  }
  return letters.slice(0, 4).join("");
}

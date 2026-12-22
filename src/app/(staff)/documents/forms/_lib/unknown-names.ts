// The names in square brackets in a file name template that are not in the known list, each once, in the order they first appear.
// A template with an unknown name is still saved; the name shows as nothing when the file is named.
export function unknownNames(text: string, known: readonly string[]): string[] {
  const names = [...new Set([...text.matchAll(/\[([^[\]]*)\]/g)].map((match) => match[1]!))];
  return names.filter((name) => !known.includes(name));
}

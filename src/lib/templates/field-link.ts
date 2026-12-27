// The link somebody gave a {{field}}, or none: not an address made from the letters of the field itself, as the editor and other programs make of "company.name". pieces: the field's letters as they stand, each with the link on
// them; the link on its name comes first, so it goes before one on the rest.
export function fieldLink<M>(pieces: readonly { words: string; link: M | undefined }[], name: string, hrefOf: (link: M) => unknown): M | undefined {
  const letters = (one: string) => one.replace(/\s|%20/g, "").toLowerCase();
  const isMade = (link: M, words: string) => {
    const address = letters(String(hrefOf(link) ?? "").replace(/^(https?:\/\/|mailto:)/i, "").replace(/\/$/, ""));
    return !address.includes("{") && [name, words].some((one) => letters(one) === address);
  };
  return pieces.find(({ link, words }) => link !== undefined && !isMade(link, words))?.link;
}

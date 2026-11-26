// Blank or missing text becomes null, so an optional field the person left empty is stored as nothing.
export function blankToNull(text: string | undefined): string | null {
  return text === undefined || text === "" ? null : text;
}

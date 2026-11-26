// A trimmed id from the URL, or undefined when it is blank.
export function cleanId(value: string | undefined): string | undefined {
  const trimmed = (value ?? "").trim().slice(0, 64);
  return trimmed === "" ? undefined : trimmed;
}

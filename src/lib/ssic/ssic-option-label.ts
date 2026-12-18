// The text a picker shows for an SSIC code: "62011 · Software development".
export function ssicOptionLabel(option: { code: string; description: string }): string {
  return option.code + " · " + option.description;
}

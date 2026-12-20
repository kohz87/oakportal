// A name without the extension it already ends in (compared without regard to case), so a template that spells the extension out does not
// double it: ("scan.pdf", ".pdf") gives "scan". Nothing changes when the name does not end that way or the extension is empty.
export function stripTrailingExtension(name: string, extension: string): string {
  if (extension === "" || name.length <= extension.length) return name;
  return name.toLowerCase().endsWith(extension.toLowerCase()) ? name.slice(0, name.length - extension.length) : name;
}

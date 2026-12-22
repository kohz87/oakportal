const SUFFIX = " (Oakportal)";

// "Board letter (Oakportal)", within the 200 characters a template's name may have.
export function convertedTemplateName(name: string): string {
  return name.trim().slice(0, 200 - SUFFIX.length).replace(/[\uD800-\uDBFF]$/, "").trimEnd() + SUFFIX;
}

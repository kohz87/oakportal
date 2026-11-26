// A colspan or rowspan attribute. Anything that is not a whole number from 2 to 99 is left out.
export function spanAttr(name: string, value: unknown): string {
  const valid = typeof value === "number" && Number.isInteger(value) && value > 1 && value < 100;
  return valid ? " " + name + '="' + String(value) + '"' : "";
}

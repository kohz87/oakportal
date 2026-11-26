// A textarea with one choice per line, as a clean list: blank lines and surrounding spaces are dropped.
export function readLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

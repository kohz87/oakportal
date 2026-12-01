// Custom resolution text as paragraphs of lines: a blank line starts a new paragraph, a single newline a line break.
export function resolutionParagraphs(body: string): string[][] {
  return body
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.split("\n").map((line) => line.trimEnd()))
    .filter((lines) => lines.some((line) => line.trim().length > 0));
}

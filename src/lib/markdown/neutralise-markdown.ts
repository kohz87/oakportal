import { neutraliseMarkdownLine } from "./neutralise-markdown-line";

const FENCE = /^ {0,3}(`{3,}|~{3,})/;

// Score's answer (or the question) made safe to write into a .md file that another program will draw. The app already shows
// raw HTML as text and refuses javascript:, data: and vbscript: links; a file opened in a Markdown viewer gets neither
// protection, and an answer can be steered by text in a client's document or email. Code fences and code spans are kept as
// written (viewers show them as text); a fence left open is closed so it cannot swallow the next entry.
export function neutraliseMarkdown(text: string): string {
  const out: string[] = [];
  let fence: string | null = null;
  for (const line of text.split(/\r?\n/)) {
    const marker = FENCE.exec(line)?.[1];
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) fence = null;
      out.push(line);
    } else if (marker) {
      fence = marker;
      out.push(line);
    } else {
      const safe = neutraliseMarkdownLine(line);
      if (safe !== null) out.push(safe);
    }
  }
  if (fence) out.push(fence);
  return out.join("\n");
}

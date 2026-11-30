export interface MarkdownLinkMatch {
  label: string;
  url: string;
  /** Index just after the closing parenthesis. */
  end: number;
}

// Scan limits keep a run of "[" or "](" from costing a full pass each (the text is already capped, this keeps it linear).
const MAX_LABEL = 500;
const MAX_URL = 2048;

// Reads [label](url) or [label](url "title") starting at the "[" at index start, or null when it is not a link.
export function matchMarkdownLink(s: string, start: number): MarkdownLinkMatch | null {
  let depth = 1;
  let i = start + 1;
  for (; i < s.length && i - start <= MAX_LABEL; i++) {
    const ch = s[i];
    if (ch === "\\") i++;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) break;
  }
  if (depth !== 0 || s[i] !== "]" || s[i + 1] !== "(") return null;
  const label = s.slice(start + 1, i);
  const urlStart = i + 2;
  let j = urlStart;
  let parens = 0;
  for (; j < s.length && j - urlStart < MAX_URL; j++) {
    const ch = s[j];
    if (ch === " " || ch === "\t" || ch === "\n") break;
    if (ch === "(") parens++;
    else if (ch === ")") {
      if (parens === 0) break;
      parens--;
    }
  }
  const url = s.slice(urlStart, j);
  while (s[j] === " " || s[j] === "\t") j++;
  if (s[j] === '"' || s[j] === "'") {
    const close = s.indexOf(s[j], j + 1);
    if (close < 0 || close - j > MAX_LABEL) return null;
    j = close + 1;
    while (s[j] === " " || s[j] === "\t") j++;
  }
  return s[j] === ")" ? { label, url, end: j + 1 } : null;
}

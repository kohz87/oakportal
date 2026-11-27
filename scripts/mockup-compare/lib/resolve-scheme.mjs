import { splitTopLevel } from "./split-top-level.mjs";

// The value of a token in one colour scheme: each light-dark(light, dark) takes its light or dark argument; other text is kept as written.
export function resolveScheme(raw, scheme) {
  const key = "light-dark(";
  let text = raw.trim();
  let at;
  while ((at = text.indexOf(key)) >= 0) {
    let depth = 0;
    let end = -1;
    for (let i = at + key.length - 1; i < text.length; i++) {
      if (text[i] === "(") depth++;
      else if (text[i] === ")") {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end < 0) break;
    const args = splitTopLevel(text.slice(at + key.length, end));
    text = text.slice(0, at) + (args[scheme === "dark" ? 1 : 0] ?? "") + text.slice(end + 1);
  }
  return text;
}

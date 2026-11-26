// Returns the number of lines that contain code (anything other than
// whitespace or comment text). Handles // and block comments, and skips
// comment markers that appear inside string or template literals.
export function countCodeLines(text, isCss) {
  let state = "code"; // "code" | "line" | "block" | "str"
  let quote = "";
  let count = 0;
  for (const line of text.split("\n")) {
    let hasCode = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      const n = line[i + 1];
      if (state === "block") {
        if (c === "*" && n === "/") {
          state = "code";
          i++;
        }
        continue;
      }
      if (state === "line") continue;
      if (state === "str") {
        hasCode = true;
        if (c === "\\") i++;
        else if (c === quote) state = "code";
        continue;
      }
      if (c === "/" && n === "*") {
        state = "block";
        i++;
        continue;
      }
      if (!isCss && c === "/" && n === "/") {
        state = "line";
        i++;
        continue;
      }
      if (c === " " || c === "\t" || c === "\r") continue;
      hasCode = true;
      if (c === '"' || c === "'" || c === "`") {
        state = "str";
        quote = c;
      }
    }
    // Single-quoted and double-quoted strings cannot span lines.
    if (state === "line") state = "code";
    if (state === "str" && quote !== "`") state = "code";
    if (hasCode) count++;
  }
  return count;
}

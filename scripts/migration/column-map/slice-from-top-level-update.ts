// For a statement that starts with WITH (common table expressions), the text from its UPDATE keyword on; the statement itself
// otherwise. Parentheses and quoted names are skipped, so an UPDATE inside a CTE body is not mistaken for the statement.
export function sliceFromTopLevelUpdate(statement: string): string {
  if (!/^WITH\b/i.test(statement)) return statement;
  let depth = 0;
  let quote = "";
  for (let i = 0; i < statement.length; i++) {
    const ch = statement[i];
    if (quote !== "") {
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(") depth += 1;
    else if (ch === ")") depth -= 1;
    else if (depth === 0 && /^UPDATE\s/i.test(statement.slice(i, i + 7)) && (i === 0 || /\s|\)/.test(statement[i - 1]))) return statement.slice(i);
  }
  return statement;
}

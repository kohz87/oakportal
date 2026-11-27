// Markdown table of the style differences for one view. Only differing rows are listed.
export function formatStyleTable(rows) {
  if (rows.length === 0) return "No style differences.";
  const out = ["| Role | Property | Mockup | Oakportal |", "| --- | --- | --- | --- |"];
  for (const r of rows) {
    const [mock, app] = [r.mock, r.app].map((v) => String(v ?? "-").replace(/\|/g, "\\|"));
    out.push("| " + r.role + " | " + r.prop + " | " + mock + " | " + app + " |");
  }
  return out.join("\n");
}

// tokens.md: a summary line, then one row per token with both sides' light and dark values and its status.
export function formatTokensMd(rows) {
  const count = (status) => rows.filter((r) => r.status === status).length;
  const out = [
    "# Token comparison: mockup vs Oakportal",
    "",
    "Mockup: the :root block of prototype-v14/index.html (light-dark() values; the dark value is the second argument). Oakportal: src/styles/tokens.css.",
    "",
    "Total " + rows.length + ": same " + count("same") + ", different " + count("different") + ", missing " + count("missing") + ".",
    "",
    "| Token | Status | Mockup light | Mockup dark | Oakportal light | Oakportal dark |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  for (const r of rows) {
    const status = r.status === "missing" ? "missing in " + r.side : r.status;
    const cells = [r.mockLight, r.mockDark, r.appLight, r.appDark].map((v) => String(v ?? "-").replace(/\|/g, "\\|"));
    out.push("| \x60" + r.name + "\x60 | " + status + " | " + cells.join(" | ") + " |");
  }
  return out.join("\n") + "\n";
}

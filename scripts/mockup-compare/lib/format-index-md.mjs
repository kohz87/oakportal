import { WIDTHS } from "./constants.mjs";
import { formatStyleTable } from "./format-style-table.mjs";

// index.md: the summary, the missing views, the skipped views, the controls not found, and one section per view.
export function formatIndexMd(entries, tokens, summary) {
  const out = [];
  out.push("# Mockup comparison index", "");
  out.push("Mockup: prototype-v14/index.html. Oakportal: BASE_URL, signed in with CHECK_EMAIL. Widths 1440, 768 and 390. Screenshots are full page. Style samples are read at 1440 in light mode.", "");
  out.push("- Views: " + summary.views + " (missing in Oakportal: " + summary.missingViews + ", skipped: " + summary.skippedViews + ", control not found: " + summary.controlsNotFound + ")");
  out.push("- Views with style differences: " + summary.styleDiffViews + " (" + summary.styleDiffRows + " rows)");
  out.push("- Tokens: " + tokens.total + " compared, " + tokens.different + " different, " + tokens.missing + " missing. See [tokens.md](./tokens.md).", "");
  out.push("## Missing views", "", "| View | Mockup view | Note |", "| --- | --- | --- |");
  for (const e of entries.filter((x) => x.appStatus === "missing")) {
    out.push("| " + e.view.id + " | " + e.view.mock + " | " + (e.view.note || "No Oakportal page") + " |");
  }
  out.push("", "## Skipped views", "", "| View | Reason |", "| --- | --- |");
  for (const e of entries.filter((x) => x.appStatus.startsWith("skipped"))) {
    out.push("| " + e.view.id + " | " + e.appStatus + " |");
  }
  out.push("", "## Controls not found", "", "| View | Width | Problem |", "| --- | --- | --- |");
  for (const e of entries) {
    for (const w of WIDTHS) {
      const cell = e.widths[w];
      if (cell && cell.app.startsWith("control not found")) out.push("| " + e.view.id + " | " + w + " | " + cell.app + " |");
    }
  }
  out.push("", "## Views", "");
  for (const e of entries) {
    out.push("### " + e.view.id + " - " + e.view.label + " (" + e.view.kind + ")", "");
    out.push("Mockup: " + e.view.mock + " | Oakportal: " + (e.view.app || "none") + (e.view.note ? " | " + e.view.note : ""), "");
    for (const side of ["mock", "app"]) {
      const links = WIDTHS.filter((w) => e.widths[w] && e.widths[w][side + "Shot"]).map((w) => "[" + w + "](./" + e.view.id + "/" + side + "-" + w + ".png)");
      out.push((side === "mock" ? "Mockup" : "Oakportal") + " screenshots: " + (links.length > 0 ? links.join(" ") : "none"), "");
    }
    const statuses = WIDTHS.filter((w) => e.widths[w]).map((w) => w + ": mockup " + e.widths[w].mock + ", Oakportal " + e.widths[w].app);
    out.push("Status: " + statuses.join("; "), "");
    out.push("Style differences (1440):", "", formatStyleTable(e.styleRows), "");
  }
  return out.join("\n") + "\n";
}

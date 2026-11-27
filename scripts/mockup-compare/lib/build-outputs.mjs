import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { OUT_DIR, STYLE_WIDTH } from "./constants.mjs";
import { diffStyles } from "./diff-styles.mjs";
import { formatIndexMd } from "./format-index-md.mjs";
import { writeTokens } from "./write-tokens.mjs";

// Writes styles.json for each view, tokens.md and index.md. Returns the summary counts.
export async function buildOutputs(views, results) {
  await mkdir(OUT_DIR, { recursive: true });
  const entries = [];
  for (const view of views) {
    const entry = results.get(view.id);
    entry.appStatus = entry.widths[STYLE_WIDTH]?.app ?? "missing";
    entry.styleRows = entry.mockStyles && entry.appStyles ? diffStyles(entry.mockStyles, entry.appStyles) : [];
    const dir = join(OUT_DIR, view.id);
    await mkdir(dir, { recursive: true });
    const styles = { view: view.id, width: STYLE_WIDTH, mock: entry.mockStyles, app: entry.appStyles, differences: entry.styleRows };
    await writeFile(join(dir, "styles.json"), JSON.stringify(styles, null, 2) + "\n");
    entries.push(entry);
  }
  const tokens = await writeTokens();
  const count = (test) => entries.filter(test).length;
  const summary = {
    views: entries.length,
    missingViews: count((e) => e.appStatus === "missing"),
    skippedViews: count((e) => e.appStatus.startsWith("skipped")),
    controlsNotFound: count((e) => Object.values(e.widths).some((w) => w.app.startsWith("control not found"))),
    styleDiffViews: count((e) => e.styleRows.length > 0),
    styleDiffRows: entries.reduce((n, e) => n + e.styleRows.length, 0),
    tokens,
    index: join(OUT_DIR, "index.md"),
    tokensFile: join(OUT_DIR, "tokens.md"),
  };
  await writeFile(summary.index, formatIndexMd(entries, tokens, summary));
  return summary;
}

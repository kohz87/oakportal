import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

let source = null;

// Injects axe-core into the page and runs it. Returns { failures, warnings }: violations of impact serious or critical
// fail the screen; the others (minor, moderate) are only warnings. Set CHECK_AXE=0 to skip.
export async function runAxe(page) {
  if (process.env.CHECK_AXE === "0") return { failures: [], warnings: [] };
  if (source === null) source = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
  await page.evaluate(source);
  const violations = await page.evaluate(async () => (await window.axe.run(document)).violations.map((v) => ({
    id: v.id, impact: v.impact, count: v.nodes.length, target: String(v.nodes[0].target).slice(0, 80),
  })));
  const failures = [];
  const warnings = [];
  for (const v of violations) {
    const text = "axe " + v.id + " (" + v.impact + ", " + v.count + " nodes, first " + v.target + ")";
    (v.impact === "serious" || v.impact === "critical" ? failures : warnings).push(text);
  }
  return { failures, warnings };
}

import type { ClearResult } from "../../../src/lib/templates/clear/clear-result";

// What a clearing would do, in ids and counts.
export function clearPlanText(result: ClearResult): string {
  const list = (title: string, ids: readonly string[]) => title + ": " + ids.length + (ids.length > 0 ? "\n  " + ids.join("\n  ") : "");
  const ids = (rows: readonly { id: string }[]) => [...new Set(rows.map((one) => one.id))];
  return [
    list("Templates that go", ids(result.templates.go)),
    list("Sections that go", ids(result.sections.go)),
    list("Templates that stay", ids(result.templates.stay)),
    list("Sections that stay", ids(result.sections.stay)),
    list("Presets touched", ids(result.presets)),
    "Saved drafts touched: " + result.drafts,
    list("Automations that are off and need another template", ids(result.automations.filter((one) => !one.on))),
    list("Automations that are on and stop this", ids(result.automations.filter((one) => one.on))),
    "Documents automations still have to make: " + result.runs,
  ].join("\n");
}

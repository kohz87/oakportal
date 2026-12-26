import type { ClearResult } from "../../../src/lib/templates/clear/clear-result";

// What a clearing would do, in ids and counts. keep: what the person named to stay.
export function clearPlanText(result: ClearResult, keep: readonly string[]): string {
  const kept = result.templates.stay.flatMap((one) => (one.suggested !== null && !keep.includes(one.id) ? [{ id: one.id, why: one.suggested }] : []));
  const list = (title: string, ids: readonly string[]) => title + ": " + ids.length + (ids.length > 0 ? "\n  " + ids.join("\n  ") : "");
  const ids = (rows: readonly { id: string }[]) => [...new Set(rows.map((one) => one.id))];
  return [
    list("Templates that go", ids(result.templates.go)),
    list("Sections that go", ids(result.sections.go)),
    list("Templates that stay", ids(result.templates.stay)),
    ...[...new Set(kept.map((one) => one.why))].map((why) => list("Of these, kept only for this reason, and --release <id> lets them go: " + why.charAt(0).toLowerCase() + why.slice(1), kept.filter((one) => one.why === why).map((one) => one.id))),
    list("Sections that stay", ids(result.sections.stay)),
    list("Presets touched", ids(result.presets)),
    "Saved drafts touched: " + result.drafts,
    list("Automations that are off and need another template", ids(result.automations.filter((one) => !one.on))),
    list("Automations that are on and stop this", ids(result.automations.filter((one) => one.on))),
    "Documents automations still have to make: " + result.runs,
  ].join("\n");
}

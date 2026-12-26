// "Needs: other Word sections and per-person answers": what a Word template needs before it can be used, for lists and refusals.
export function wordTemplateNeedsText(needs: readonly string[]): string {
  return needs.length === 0 ? "Ready" : "Needs: " + needs.join(" and ");
}

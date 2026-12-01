// The labels of the checklist items that are not ticked yet, in order.
export function untickedLabels(items: readonly { label: string; isCompleted: boolean }[]): string[] {
  return items.filter((item) => !item.isCompleted).map((item) => item.label);
}

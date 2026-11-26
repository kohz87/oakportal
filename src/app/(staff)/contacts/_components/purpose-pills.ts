// Purposes (and the free label, when it adds something) of a contact detail, shown as small pills after the value.
export function purposePills(detail: { label: string | null; purposes?: readonly string[] }): string[] {
  const texts = [...(detail.purposes ?? [])];
  if (detail.label && !texts.includes(detail.label)) texts.push(detail.label);
  return texts;
}

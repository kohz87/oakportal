// The question key of a control name like "answer:ROLES#2" (here ROLES), or null when the name has no such form.
export function questionOfInputName(name: string | undefined): string | null {
  const match = /^answer:(.+?)(?:#\d+)?$/.exec(name ?? "");
  return match ? match[1] : null;
}

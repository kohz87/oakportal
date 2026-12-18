// The toast after the owner menu. Nothing is said (null) when the person picked the owner who is already set: the service changes nothing then.
// The menu marks the person's own entry "(you)"; the toast leaves that out.
export function ownerToastText(next: string, label: string, current: string | null): string | null {
  if (next === (current ?? "")) return null;
  return next ? "Owner changed to " + label.replace(/ \(you\)$/, "") : "Owner cleared";
}

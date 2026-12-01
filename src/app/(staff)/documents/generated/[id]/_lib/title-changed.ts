// True when the typed name is a real change: not blank, and different from the saved name once spaces at the ends are ignored.
export function titleChanged(saved: string, typed: string): boolean {
  const next = typed.trim();
  return next !== "" && next !== saved.trim();
}

// The names of the answers this tab changed since its last confirmed save; null when the saved text does not say.
export function savedChanges(raw: string | null): string[] | null {
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as { changed?: unknown } | null;
    return typeof parsed?.changed === "string" ? parsed.changed.split(",").filter(Boolean) : null;
  } catch {
    return null;
  }
}

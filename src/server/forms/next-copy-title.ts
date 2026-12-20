// The name for a copy of a form: "T (copy)", then "T (copy 2)", "T (copy 3)" and so on, the first one not already taken.
// Taken names are compared ignoring case and edge spaces. The whole name stays within 200 characters: the base name is
// shortened to make room, the suffix is never cut.
const TITLE_LIMIT = 200;

export function nextCopyTitle(title: string, taken: readonly string[]): string {
  const base = title.trim();
  const used = new Set(taken.map((name) => name.trim().toLowerCase()));
  for (let n = 1; ; n++) {
    const suffix = n === 1 ? " (copy)" : " (copy " + n + ")";
    const kept = base.slice(0, TITLE_LIMIT - suffix.length).trimEnd();
    const candidate = kept + suffix;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
}

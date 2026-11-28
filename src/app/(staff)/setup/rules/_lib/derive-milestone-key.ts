// The milestone key (first-reminder) made from a milestone name; "due" when there is none. A key must start with a letter.
export function deriveMilestoneKey(name: string): string {
  const parts = name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  if (parts.length === 0) return "due";
  const key = parts.join("-");
  return (/^[a-z]/.test(key) ? key : "m-" + key).slice(0, 64);
}

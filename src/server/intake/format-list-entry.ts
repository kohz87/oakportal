// One entry of a list value: text as it is, a person as "Name <email>".
export function formatListEntry(entry: unknown): string {
  if (typeof entry === "string") return entry;
  if (entry && typeof entry === "object") {
    const { name, email } = entry as Record<string, unknown>;
    if (typeof email === "string") return typeof name === "string" ? name + " <" + email + ">" : email;
  }
  return String(entry ?? "");
}

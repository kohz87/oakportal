// What the page knows about each entry's ID number: kept on the draft ("stored"), cleared because the saved one was wrong
// ("cleared"), or nothing saved ("none"). The page never shows an ID number back, so only this state reaches it.
export type EntryIdState = "stored" | "cleared" | "none";

export function entryIdState(raw: unknown, entries: number): EntryIdState[] {
  const slots = Array.isArray(raw) ? raw : [];
  return Array.from({ length: entries }, (_, entry) => {
    const slot = slots[entry];
    if (slot && typeof slot === "object" && typeof (slot as { encrypted?: unknown }).encrypted === "string") return "stored";
    if (slot && typeof slot === "object" && (slot as { cleared?: unknown }).cleared === true) return "cleared";
    return "none";
  });
}

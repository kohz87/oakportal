// Text for the values agent proposals carry as objects: a contact merge ("Mei Ling Tan (old) into Mei Ling Tan") and a new task
// owner (the owner's name, or "No owner"). Returns null for any other value.
export function formatAgentWriteValue(value: unknown): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.masterName === "string" && Array.isArray(record.sourceNames)) {
    const sources = record.sourceNames.filter((name): name is string => typeof name === "string" && name !== "");
    return (sources.length > 0 ? sources.join(", ") : "Other contacts") + " into " + record.masterName;
  }
  if ("ownerId" in record) {
    if (record.ownerId === null) return "No owner";
    return typeof record.name === "string" && record.name !== "" ? record.name : "Owner";
  }
  return null;
}

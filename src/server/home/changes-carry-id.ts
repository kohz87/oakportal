// Whether a proposal's changes name a record: one of its own ids (id, resourceId or any key ending in Id other than
// companyId) holds the record id.
export function changesCarryId(changes: unknown, recordId: string): boolean {
  if (typeof changes !== "object" || changes === null || Array.isArray(changes)) return false;
  return Object.entries(changes).some(
    ([key, value]) => value === recordId && key !== "companyId" && (key === "id" || key.endsWith("Id")),
  );
}

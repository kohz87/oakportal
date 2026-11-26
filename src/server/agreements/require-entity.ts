import { ValidationError } from "@/lib/errors";

// The agreement entity row for a company covered by this agreement; a company not on it is an error.
export function requireEntity(entityIds: ReadonlyMap<string, string>, companyId: string): string {
  const id = entityIds.get(companyId);
  if (!id) throw new ValidationError("A company on this service is not on the agreement.");
  return id;
}

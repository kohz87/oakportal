import { describe, expect, it } from "vitest";
import { rosterServiceWhere } from "./roster-service-where";

describe("rosterServiceWhere", () => {
  it("has no search clause without text, and keeps live companies only", () => {
    const where = rosterServiceWhere("active", "  ");
    expect(where).toMatchObject({ deletedAt: null, status: "ACTIVE", company: { deletedAt: null } });
    expect(where.OR).toBeUndefined();
  });
  it("matches service name, company name or UEN in the database, with the typed text escaped", () => {
    const where = rosterServiceWhere("all", "50%_x");
    expect(where.OR).toHaveLength(3);
    expect(JSON.stringify(where.OR)).toContain("50\\\\%\\\\_x");
  });
});

import { describe, expect, it } from "vitest";
import { ROLE_SEEDS } from "../prisma/seed-data/roles";

function actionsOn(role: string, resource: string): string[] {
  const seed = ROLE_SEEDS.find((r) => r.name === role);
  const grant = seed?.grants.find(([name]) => name === resource);
  return grant ? [...grant[1]] : [];
}

describe("seeded roles", () => {
  it("keeps backup and mcp for Admin only", () => {
    for (const resource of ["backup", "mcp"]) {
      expect(actionsOn("Admin", resource).length).toBe(5);
      expect(actionsOn("Manager", resource)).toEqual([]);
      expect(actionsOn("Auditor", resource)).toEqual([]);
    }
  });

  it("lets Manager read connectors but not change them, and Auditor read audit only", () => {
    expect(actionsOn("Manager", "connectors")).toEqual(["READ"]);
    expect(actionsOn("Admin", "connectors")).toEqual(expect.arrayContaining(["READ", "CREATE", "UPDATE"]));
    expect(actionsOn("Auditor", "audit")).toEqual(["READ"]);
    expect(actionsOn("Auditor", "connectors")).toEqual([]);
  });

  it("gives Admin the bin and workspace actions the setup screens need", () => {
    expect(actionsOn("Admin", "bin")).toEqual(expect.arrayContaining(["READ", "UPDATE", "DELETE"]));
    expect(actionsOn("Admin", "workspace")).toEqual(expect.arrayContaining(["READ", "UPDATE"]));
  });
});

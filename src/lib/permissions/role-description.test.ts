import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ROLE_SEEDS } from "../../../prisma/seed-data/roles";
import { roleDescription } from "./role-description";

const OLD = { Manager: "Manage assigned companies and operational workflows", Staff: "Read and work on assigned companies" };

describe("roleDescription", () => {
  it("shows the true text for a system role that still has the first one, the same text a new install gets", () => {
    for (const [name, description] of Object.entries(OLD)) {
      const shown = roleDescription({ isSystem: true, description });
      expect(shown).toMatch(/all companies .*in this workspace/);
      expect(shown).toBe(ROLE_SEEDS.find((seed) => seed.name === name)!.description);
    }
  });
  it("no seeded role speaks of assigned companies", () => {
    for (const seed of ROLE_SEEDS) expect(seed.description).not.toMatch(/assigned/);
  });
  it("leaves every other text, and a firm's own role, as written", () => {
    expect(roleDescription({ isSystem: false, description: OLD.Staff })).toBe(OLD.Staff);
    fc.assert(fc.property(fc.boolean(), fc.string(), (isSystem, description) => {
      expect(roleDescription({ isSystem, description })).toBe(description);
    }));
  });
});

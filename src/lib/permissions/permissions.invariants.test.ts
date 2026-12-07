import { describe, expect, it } from "vitest";
import { PermissionAction } from "@/generated/prisma/client";
import { codeLabel } from "@/lib/labels/code-label";
import { envelopeStatusLabel } from "@/server/esigning/envelope-status-label";
import { ROLE_SEEDS } from "../../../prisma/seed-data/roles";
import { PERMISSION_RESOURCES } from "./resources";
import { toPermissionAction } from "./to-permission-action";

// The seeded roles, checked for every role, every resource and every pair of roles.
const ACTIONS = Object.values(PermissionAction);
const roles = ROLE_SEEDS.map((role) => ({
  name: role.name,
  has: new Set(role.grants.flatMap(([resource, actions]) => actions.map((action) => resource + "|" + action))),
  grants: role.grants,
}));
const role = (name: string) => roles.find((r) => r.name === name)!;
const subset = (small: Set<string>, big: Set<string>) => [...small].every((key) => big.has(key));

describe("seeded roles", () => {
  it("the resource list has no duplicates and every grant names a listed resource and a real action", () => {
    expect(new Set(PERMISSION_RESOURCES).size).toBe(PERMISSION_RESOURCES.length);
    for (const r of roles) {
      for (const [resource, actions] of r.grants) {
        expect(PERMISSION_RESOURCES as readonly string[]).toContain(resource);
        for (const action of actions) expect(ACTIONS).toContain(action);
      }
    }
  });

  it("role names are unique and Admin holds every action on every resource", () => {
    expect(new Set(roles.map((r) => r.name)).size).toBe(roles.length);
    for (const resource of PERMISSION_RESOURCES) for (const action of ACTIONS) expect(role("Admin").has.has(resource + "|" + action)).toBe(true);
  });

  it("for every pair of roles, one holds everything the other holds exactly in these 13 cases and in no other (the hierarchy)", () => {
    const found: string[] = [];
    for (const a of roles) for (const b of roles) if (a !== b && subset(a.has, b.has)) found.push(a.name + " <= " + b.name);
    expect(found.sort()).toEqual(
      [
        "Manager <= Admin", "Staff <= Admin", "Staff <= Manager", "Auditor <= Admin", "Auditor <= Manager", "Data Entry Clerk <= Admin",
        "Data Entry Clerk <= Manager", "Data Entry Clerk <= Staff", "Document Manager <= Admin", "Document Manager <= Manager",
        "Report Viewer <= Admin", "Report Viewer <= Manager", "Report Viewer <= Auditor",
      ].sort(),
    );
  });

  it("the auditor and the report viewer can only read: no create, update, delete or approve on any resource", () => {
    for (const name of ["Auditor", "Report Viewer"]) {
      for (const key of role(name).has) expect(key.endsWith("|READ")).toBe(true);
    }
  });

  it("only Admin holds backup and mcp, and only Admin can delete users, roles, workspace settings and the bin", () => {
    for (const r of roles.filter((x) => x.name !== "Admin")) {
      for (const resource of ["backup", "mcp"]) for (const action of ACTIONS) expect(r.has.has(resource + "|" + action)).toBe(false);
      for (const resource of ["users", "roles", "bin", "workspace"]) expect(r.has.has(resource + "|DELETE")).toBe(false);
    }
  });

  it("no role other than Admin and Manager can change users, roles, connectors, backups, mcp or the audit log", () => {
    for (const r of roles.filter((x) => x.name !== "Admin" && x.name !== "Manager")) {
      for (const resource of ["users", "roles", "connectors", "backup", "mcp", "audit"]) {
        for (const action of ACTIONS.filter((a) => a !== "READ")) expect(r.has.has(resource + "|" + action)).toBe(false);
      }
    }
  });

  it("only Admin can change connectors", () => {
    for (const r of roles.filter((x) => x.name !== "Admin")) {
      for (const action of ACTIONS.filter((a) => a !== "READ")) expect(r.has.has("connectors|" + action)).toBe(false);
    }
  });

  it("holding update or delete on a resource always comes with reading it (no write-only access)", () => {
    for (const r of roles) {
      for (const resource of PERMISSION_RESOURCES) {
        const writes = ["CREATE", "UPDATE", "DELETE", "APPROVE"].some((action) => r.has.has(resource + "|" + action));
        if (writes) expect(r.has.has(resource + "|READ")).toBe(true);
      }
    }
  });
});

describe("permission action names", () => {
  it("every action maps in both spellings, and a name that is not an action never maps, even an inherited property name", () => {
    for (const action of ACTIONS) {
      expect(toPermissionAction(action)).toBe(action);
      expect(toPermissionAction(action.toLowerCase() as "read")).toBe(action);
    }
    // Counterexample found: "constructor" used to map to Object's constructor function instead of throwing.
    for (const bad of ["constructor", "toString", "hasOwnProperty", "__proto__", "valueOf", "", "Read"]) expect(() => toPermissionAction(bad as "read")).toThrow();
  });
});

describe("labels of codes", () => {
  it("a word that happens to be an Object property name stays as typed", () => {
    // Counterexample found: codeLabel("constructor") and envelopeStatusLabel("constructor") used to return a function.
    for (const word of Object.getOwnPropertyNames(Object.prototype)) {
      expect(codeLabel(word)).toBe(word);
      expect(envelopeStatusLabel(word)).toBe(word);
    }
  });
});

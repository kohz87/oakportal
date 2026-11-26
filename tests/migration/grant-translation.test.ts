import { describe, expect, it } from "vitest";
import { translateGrant } from "../../scripts/migration/migrate/modules/identity/translate-grant";
import { isUnfinishedStatus } from "../../scripts/migration/migrate/rules/is-unfinished-status";
import { queueRules } from "../../scripts/migration/migrate/rules/queue-rules";

describe("translateGrant", () => {
  it("turns manage into the four everyday actions, export into read and import into create", () => {
    expect(translateGrant("esigning", "manage")).toEqual([
      { resource: "esigning", action: "READ" },
      { resource: "esigning", action: "CREATE" },
      { resource: "esigning", action: "UPDATE" },
      { resource: "esigning", action: "DELETE" },
    ]);
    expect(translateGrant("company", "export")).toEqual([{ resource: "companies", action: "READ" }]);
    expect(translateGrant("contact", "import")).toEqual([{ resource: "contacts", action: "CREATE" }]);
  });

  it("maps a document grant onto the vault and generation, and never to a wider resource", () => {
    expect(translateGrant("document", "read")?.map((g) => g.resource)).toEqual(["vault", "generation"]);
  });

  it("returns null for a resource or action Oakportal does not have", () => {
    expect(translateGrant("contract", "read")).toBeNull();
    expect(translateGrant("company", "teleport")).toBeNull();
  });
});

describe("unfinished queue rows", () => {
  it("recognises the states a job would pick up again", () => {
    for (const s of ["PENDING", "PROCESSING", "FAILED_RETRYABLE"]) expect(isUnfinishedStatus(s)).toBe(true);
    for (const s of ["SUCCEEDED", "COMPLETED", "FAILED_PERMANENT", "REVIEW_REQUIRED", null]) expect(isUnfinishedStatus(s)).toBe(false);
  });

  it("turns them into FAILED_PERMANENT and clears the claim", () => {
    const rules = queueRules("lastError");
    const rule = (to: string) => rules.find((r) => r.to === to);
    const ctx = {} as never;
    expect(rule("status")?.transform?.("PENDING", { status: "PENDING" }, ctx)).toBe("FAILED_PERMANENT");
    expect(rule("status")?.transform?.("SUCCEEDED", { status: "SUCCEEDED" }, ctx)).toBe("SUCCEEDED");
    expect(rule("claimToken")?.transform?.("x", {}, ctx)).toBeNull();
    expect(rule("leaseExpiresAt")?.transform?.(new Date(), {}, ctx)).toBeNull();
    expect(rule("lastError")?.transform?.("PENDING", { status: "PENDING" }, ctx)).toMatch(/will not be sent/);
    expect(rule("lastError")?.transform?.("SUCCEEDED", { status: "SUCCEEDED", lastError: "old" }, ctx)).toBe("old");
  });
});

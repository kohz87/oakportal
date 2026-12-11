import { describe, expect, it } from "vitest";
import { buildDeadlineWhere } from "./build-deadline-where";

const clauses = (filters: Parameters<typeof buildDeadlineWhere>[0]) => buildDeadlineWhere(filters).AND as Record<string, unknown>[];

describe("buildDeadlineWhere", () => {
  it("counts To be confirmed as open, not yet late, with an unconfirmed filing status or a provisional period", () => {
    const clause = clauses({ unconfirmed: true }).find((entry) => "OR" in entry);
    expect(clause).toMatchObject({ status: "OPEN", OR: [{ filingStatusUnconfirmed: true }, { periodProvisional: true }] });
    expect(clause?.operativeDueDate).toHaveProperty("gte");
  });

  it("counts Pending filing as open, not yet late, with a settled date", () => {
    const clause = clauses({ pending: true }).find((entry) => "periodProvisional" in entry);
    expect(clause).toMatchObject({ status: "OPEN", filingStatusUnconfirmed: false, periodProvisional: false });
    expect(clause?.operativeDueDate).toHaveProperty("gte");
  });

  it("lists Date to check as every open deadline needing a check, whatever its timing", () => {
    const clause = clauses({ needsCheck: true }).find((entry) => "OR" in entry);
    expect(clause).toMatchObject({ status: "OPEN", OR: [{ filingStatusUnconfirmed: true }, { periodProvisional: true }] });
    expect(clause).not.toHaveProperty("operativeDueDate");
  });

  it("puts a deadline under a service when the service owns it or delivers it", () => {
    expect(clauses({ serviceId: "s1" })).toContainEqual({ OR: [{ clientServiceId: "s1" }, { deliveryClientServiceId: "s1" }] });
  });

  it("counts Overdue as open and due before today", () => {
    expect(clauses({ overdue: true }).find((entry) => entry.status === "OPEN")?.operativeDueDate).toHaveProperty("lt");
  });

  it("matches No owner as neither a monitoring owner nor a client owner", () => {
    const found = clauses({ ownerId: "none" });
    expect(found).toContainEqual({ monitoringOwnerId: null, company: { ownerUserId: null } });
    expect(found.some((entry) => "OR" in entry)).toBe(false);
  });
});

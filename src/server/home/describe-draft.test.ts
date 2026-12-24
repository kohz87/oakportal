import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { describeDraft } from "./describe-draft";

const world = vi.hoisted(() => ({ mayApprove: true, fields: [] as object[] }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({ proposalField: { findMany: async () => world.fields }, company: { findMany: async () => [{ id: "c1", name: "ZZ UX TEST Pte. Ltd." }] } }),
}));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, resource: string) => resource !== "intake" || world.mayApprove }));
vi.mock("@/lib/workspace/load-user-names", () => ({ loadUserNames: async () => new Map([["u1", "Mei Ling Tan"]]) }));
vi.mock("@/server/intake/appliers/resolve-resource-applier", () => ({ resolveResourceApplier: () => ({ id: "task-create" }) }));

const changes = { op: "createTask", title: "T", companyId: "c1", ownerId: "u1", description: "Why", priority: "HIGH", dueDate: "2026-12-31" };
const draft = () =>
  describeDraft({} as Ctx, { id: "p1", status: "PENDING", createdAt: new Date(), companyId: null, contactId: null, resourceId: null, resource: "tasks", title: null, sourceName: "Score", changes });

beforeEach(() => Object.assign(world, { mayApprove: true, fields: [] }));

describe("Score's draft on the Start here card", () => {
  it("shows every row when it can be approved there", async () => {
    const shown = await draft();
    expect(shown).toMatchObject({ canApprove: true, more: 0 });
    expect(shown.lines.map((line) => line.label).sort()).toEqual(["Company", "Description", "Due date", "Owner", "Priority"]);
  });
  it("gives three rows and says how many more there are when it cannot", async () => {
    world.mayApprove = false;
    expect(await draft()).toMatchObject({ canApprove: false, more: 2, lines: { length: 3 } });
    Object.assign(world, { mayApprove: true, fields: [{ currentValue: null, incomingValue: "x" }] });
    expect(await draft()).toMatchObject({ canApprove: false, more: 3, lines: { length: 3 } });
  });
});

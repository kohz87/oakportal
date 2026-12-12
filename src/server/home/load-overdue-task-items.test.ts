import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const { tasks } = vi.hoisted(() => ({
  tasks: [
    { id: "t1", title: "Chase accounts", companyId: "c1", dueDate: new Date("2026-10-31T00:00:00Z") },
    { id: "t2", title: "Send letter", companyId: "c1", dueDate: new Date("2026-12-12T00:00:00Z") },
  ],
}));

vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ task: { count: async () => 2, findMany: async () => tasks } }) }));
vi.mock("@/server/intake/company-names", () => ({ loadCompanyNames: async () => new Map([["c1", "Kopi Lane Holdings Pte. Ltd."]]) }));

import { makeHomeClock } from "./home-clock";
import { loadOverdueTaskItems } from "./load-overdue-task-items";

// The second line of an overdue task row says when it was due first, with the short company name.
describe("loadOverdueTaskItems context", () => {
  it("leads with the date and drops Pte. Ltd.", async () => {
    const { items } = await loadOverdueTaskItems({ userId: "u1" } as Ctx, makeHomeClock(new Date("2026-12-12T04:00:00Z")));
    expect(items.map((item) => item.context)).toEqual(["Was due 31 Oct 2026 · Kopi Lane Holdings", "Due today · Kopi Lane Holdings"]);
  });
});

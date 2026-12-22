import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const { scoped } = vi.hoisted(() => ({
  scoped: {
    form: { findMany: vi.fn() },
    formField: { findMany: vi.fn(), groupBy: vi.fn() },
  },
}));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => scoped }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: vi.fn() }));

import { listForms } from "./list-forms";

const ctx: Ctx = { userId: "u1", workspaceId: "w1", roleId: "r1", actor: "person", channel: "portal" };

describe("listForms", () => {
  it("counts questions in the database, not by loading one row per question", async () => {
    scoped.form.findMany.mockResolvedValue([{ id: "f1", title: "KYC" }, { id: "f2", title: "Intake" }]);
    scoped.formField.groupBy.mockResolvedValue([{ formId: "f1", _count: { _all: 7 } }]);
    const rows = await listForms(ctx);
    expect(rows.map((row) => row.fieldCount)).toEqual([7, 0]);
    expect(scoped.formField.findMany).not.toHaveBeenCalled();
  });

  it("asks the database for last changed first by default, newest first for created (the id last, so equal times keep one order between pages), and orders by name here ignoring capitals", async () => {
    scoped.form.findMany.mockResolvedValue([{ id: "f1", title: "banana" }, { id: "f2", title: "Apple" }, { id: "f3", title: "cherry" }]);
    scoped.formField.groupBy.mockResolvedValue([]);
    await listForms(ctx);
    expect(scoped.form.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ orderBy: [{ updatedAt: "desc" }, { id: "asc" }] }));
    await listForms(ctx, { sort: "created" });
    expect(scoped.form.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ orderBy: [{ createdAt: "desc" }, { id: "asc" }] }));
    const byName = await listForms(ctx, { sort: "name" });
    expect(byName.map((row) => row.title)).toEqual(["Apple", "banana", "cherry"]);
  });
});

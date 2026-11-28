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
});

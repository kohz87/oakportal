import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listTasks } from "@/server/tasks/list-tasks";
import { loadCompanyTasks } from "./load-company-tasks";

vi.mock("@/server/tasks/list-tasks", () => ({ listTasks: vi.fn() }));

const ctx = { userId: "u1", roleId: "r1" } as unknown as Ctx;
const task = (id: string) => ({ id });

// Answers the way the service does: by the filter asked for, at most `limit` rows.
function answer(data: { open: string[]; completed: string[]; cancelled: string[] }) {
  vi.mocked(listTasks).mockImplementation((async (_ctx: Ctx, input: { open?: boolean; status?: string; limit: number }) => {
    const all = input.open ? data.open : input.status === "COMPLETED" ? data.completed : data.cancelled;
    return { rows: all.slice(0, input.limit).map(task), total: all.length };
  }) as never);
}
const ids = (found: Awaited<ReturnType<typeof loadCompanyTasks>>) => (found?.rows as unknown as { id: string }[]).map((row) => row.id);

beforeEach(() => {
  vi.mocked(listTasks).mockReset();
});

describe("loadCompanyTasks", () => {
  it("asks for open tasks only in the open view", async () => {
    answer({ open: ["o1"], completed: ["c1"], cancelled: [] });
    expect(ids(await loadCompanyTasks(ctx, "c1", "open"))).toEqual(["o1"]);
    expect(vi.mocked(listTasks).mock.calls[0]?.[1]).toMatchObject({ companyId: "c1", open: true });
  });

  // Regression: Done listed the oldest completed tasks first, so past 50 the recent ones were cut off.
  it("asks for the latest due first in the done view", async () => {
    answer({ open: [], completed: ["c1"], cancelled: [] });
    await loadCompanyTasks(ctx, "c1", "done");
    expect(vi.mocked(listTasks).mock.calls[0]?.[1]).toMatchObject({ status: "COMPLETED", sort: { key: "dueLabel", dir: "desc" } });
  });

  // Regression: All read 200 rows in due-date order and then put open first, so a long history hid the open tasks.
  it("puts open tasks before completed ones in the all view even when completed tasks fill the list", async () => {
    const completed = Array.from({ length: 210 }, (_, index) => "c" + index);
    answer({ open: ["o1", "o2", "o3"], completed, cancelled: ["x1"] });
    const found = await loadCompanyTasks(ctx, "c1", "all");
    expect(ids(found).slice(0, 3)).toEqual(["o1", "o2", "o3"]);
    expect(found?.rows).toHaveLength(50);
    expect(found?.total).toBe(3 + 210 + 1);
    expect(ids(found)).not.toContain("x1");
  });

  it("lists cancelled tasks after completed ones when there is room", async () => {
    answer({ open: ["o1"], completed: ["c1"], cancelled: ["x1"] });
    expect(ids(await loadCompanyTasks(ctx, "c1", "all"))).toEqual(["o1", "c1", "x1"]);
  });

  it("gives null when the person may not read tasks", async () => {
    vi.mocked(listTasks).mockRejectedValue(new PermissionError());
    expect(await loadCompanyTasks(ctx, "c1", "all")).toBeNull();
  });
});

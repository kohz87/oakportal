import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const loaders = vi.hoisted(() => ({ deadlines: vi.fn(), tasks: vi.fn() }));
vi.mock("./load-deadline-entries", () => ({ loadDeadlineEntries: loaders.deadlines }));
vi.mock("./load-task-entries", () => ({ loadTaskEntries: loaders.tasks }));

import { loadCalendarEntries } from "./load-calendar-entries";

const ctx = { workspaceId: "ws" } as Ctx;
const day = (d: Date) => d.toISOString().slice(0, 10);

beforeEach(() => {
  vi.clearAllMocks();
  loaders.deadlines.mockResolvedValue([]);
  loaders.tasks.mockResolvedValue([]);
  delete process.env.APP_URL;
});

describe("loadCalendarEntries", () => {
  it("asks for today in Singapore up to 180 days later, both days included", async () => {
    // 16:30 UTC on 8 Dec is 00:30 on 9 Dec in Singapore.
    await loadCalendarEntries(ctx, new Date("2026-12-08T16:30:00Z"));
    const [, from, to] = loaders.deadlines.mock.calls[0] as [Ctx, Date, Date];
    expect(day(from)).toBe("2026-12-09");
    expect(day(to)).toBe("2027-06-07");
    expect(loaders.tasks.mock.calls[0]).toEqual([ctx, from, to]);
  });

  it("leaves the link as a path without APP_URL and adds the host with it", async () => {
    const entry = { kind: "TASK", sourceId: "t1", title: "x", companyName: null, dayKey: "2026-12-20", responsible: null, statusText: "Open", link: "/tasks/t1" };
    loaders.tasks.mockResolvedValue([entry]);
    expect((await loadCalendarEntries(ctx))[0]?.link).toBe("/tasks/t1");
    process.env.APP_URL = "https://portal.firm.example";
    expect((await loadCalendarEntries(ctx))[0]?.link).toBe("https://portal.firm.example/tasks/t1");
  });
});

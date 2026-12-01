import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const count = vi.fn();
vi.mock("@/server/deadlines/count-overdue-deadlines", () => ({ countOverdueDeadlines: (...args: unknown[]) => count(...args) }));

import { overdueDeadlineNotices } from "./overdue-deadline-notices";

const ctx = {} as Ctx;

describe("overdueDeadlineNotices", () => {
  beforeEach(() => count.mockReset());

  it("is empty when nothing is overdue", async () => {
    count.mockResolvedValue(0);
    expect(await overdueDeadlineNotices(ctx)).toEqual([]);
  });

  it("opens the deadlines already filtered to the overdue ones", async () => {
    count.mockResolvedValue(3);
    const [item] = await overdueDeadlineNotices(ctx);
    expect(item?.title).toBe("3 filings overdue");
    expect(item?.href).toBe("/deadlines?overdue=1");
  });

  it("uses the singular for one filing", async () => {
    count.mockResolvedValue(1);
    const [item] = await overdueDeadlineNotices(ctx);
    expect(item?.title).toBe("1 filing overdue");
  });
});

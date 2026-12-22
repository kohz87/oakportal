import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const { findMany, partials } = vi.hoisted(() => ({ findMany: vi.fn(), partials: vi.fn(async () => [] as object[]) }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ documentTemplate: { findMany }, templatePartial: { findMany: partials } }) }));
vi.mock("@/lib/templates/is-tiptap-node", () => ({ isTiptapNode: () => true }));
vi.mock("@/lib/templates/template-partial-keys", () => ({ templatePartialKeys: (json: { keys: string[] }) => json.keys }));

import { partialUsageCounts } from "./partial-usage";

const ctx: Ctx = { userId: "u1", workspaceId: "w1", roleId: "r1", actor: "person", channel: "portal" };

describe("partialUsageCounts", () => {
  it("reads templates a page at a time and counts across pages", async () => {
    const page1 = Array.from({ length: 100 }, (_, i) => ({ id: "t" + String(i).padStart(3, "0"), contentJson: { keys: ["footer"] } }));
    const page2 = [{ id: "t100", contentJson: { keys: ["footer", "header"] } }];
    findMany.mockResolvedValueOnce(page1).mockResolvedValueOnce(page2);
    const counts = await partialUsageCounts(ctx);
    expect(counts.get("footer")).toBe(101);
    expect(counts.get("header")).toBe(1);
    expect(findMany).toHaveBeenCalledTimes(2);
    expect(findMany.mock.calls[0][0].take).toBe(100);
    expect(findMany.mock.calls[1][0].where.id).toEqual({ gt: "t099" });
  });

  it("counts a partial that a template prints only through another one, once per template", async () => {
    partials.mockResolvedValueOnce([{ name: "outer", contentJson: { keys: ["inner"] } }, { name: "inner", contentJson: { keys: ["outer"] } }]);
    findMany.mockResolvedValueOnce([{ id: "t1", contentJson: { keys: ["outer"] } }, { id: "t2", contentJson: { keys: ["inner", "outer"] } }]);
    expect(await partialUsageCounts(ctx)).toEqual(new Map([["outer", 2], ["inner", 2]]));
  });
});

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
    partials.mockResolvedValueOnce([{ id: "f", name: "footer", contentJson: { keys: [] } }, { id: "h", name: "header", contentJson: { keys: [] } }]);
    findMany.mockResolvedValueOnce(page1).mockResolvedValueOnce(page2);
    const counts = await partialUsageCounts(ctx);
    expect(counts.get("footer")).toBe(101);
    expect(counts.get("header")).toBe(1);
    expect(findMany).toHaveBeenCalledTimes(2);
    expect(findMany.mock.calls[0][0].take).toBe(100);
    expect(findMany.mock.calls[1][0].where.id).toEqual({ gt: "t099" });
  });

  it("counts a partial that a template prints only through another one, once per template", async () => {
    partials.mockResolvedValueOnce([{ id: "o", name: "outer", contentJson: { keys: ["inner"] } }, { id: "i", name: "inner", contentJson: { keys: ["outer"] } }]);
    findMany.mockResolvedValueOnce([{ id: "t1", contentJson: { keys: ["outer"] } }, { id: "t2", contentJson: { keys: ["inner", "outer"] } }]);
    expect(await partialUsageCounts(ctx)).toEqual(new Map([["outer", 2], ["inner", 2]]));
  });

  it("counts a standard resolution, which a template keeps by its id", async () => {
    partials.mockResolvedValueOnce([{ id: "p1", name: "bank", contentJson: { keys: ["foot"] } }, { id: "p2", name: "foot", contentJson: { keys: [] } }]);
    findMany.mockResolvedValueOnce([{ id: "t1", contentJson: { keys: [] }, resolutionPreset: { subject: "", sections: [{ id: "one", kind: "PARTIAL", heading: "ZZ", partialId: "p1" }] } }]);
    expect(await partialUsageCounts(ctx)).toEqual(new Map([["bank", 1], ["foot", 1]]));
  });
});

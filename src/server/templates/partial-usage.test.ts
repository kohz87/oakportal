import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const { findMany, partials } = vi.hoisted(() => ({ findMany: vi.fn(), partials: vi.fn(async () => [] as object[]) }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ documentTemplate: { findMany }, templatePartial: { findMany: partials } }) }));

import { partialUsageCounts } from "./partial-usage";

const ctx: Ctx = { userId: "u1", workspaceId: "w1", roleId: "r1", actor: "person", channel: "portal" };

// A text that names these sections.
const names = (...keys: string[]) => ({ content: "", contentJson: { type: "doc", content: ["ZZ", ...keys.map((key) => "{{> " + key + "}}")].map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) } });

describe("partialUsageCounts", () => {
  it("reads templates a page at a time and counts across pages", async () => {
    const page1 = Array.from({ length: 100 }, (_, i) => ({ id: "t" + String(i).padStart(3, "0"), ...names("footer") }));
    const page2 = [{ id: "t100", ...names("footer", "header") }];
    partials.mockResolvedValueOnce([{ id: "f", name: "footer", ...names() }, { id: "h", name: "header", ...names() }]);
    findMany.mockResolvedValueOnce(page1).mockResolvedValueOnce(page2);
    const counts = await partialUsageCounts(ctx);
    expect(counts.get("footer")).toBe(101);
    expect(counts.get("header")).toBe(1);
    expect(findMany).toHaveBeenCalledTimes(2);
    expect(findMany.mock.calls[0][0].take).toBe(100);
    expect(findMany.mock.calls[1][0].where.id).toEqual({ gt: "t099" });
  });

  it("counts a partial that a template prints only through another one, once per template", async () => {
    partials.mockResolvedValueOnce([{ id: "o", name: "outer", ...names("inner") }, { id: "i", name: "inner", ...names("outer") }]);
    findMany.mockResolvedValueOnce([{ id: "t1", ...names("outer") }, { id: "t2", ...names("inner", "outer") }]);
    expect(await partialUsageCounts(ctx)).toEqual(new Map([["outer", 2], ["inner", 2]]));
  });

  it("counts a standard resolution, which a template keeps by its id", async () => {
    partials.mockResolvedValueOnce([{ id: "p1", name: "bank", ...names("foot") }, { id: "p2", name: "foot", ...names() }]);
    findMany.mockResolvedValueOnce([{ id: "t1", ...names(), resolutionPreset: { subject: "", sections: [{ id: "one", kind: "PARTIAL", heading: "ZZ", partialId: "p1" }] } }]);
    expect(await partialUsageCounts(ctx)).toEqual(new Map([["bank", 1], ["foot", 1]]));
  });
});

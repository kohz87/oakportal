import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { loadEnvelopeStageChoices } from "./load-envelope-stage-choices";

const state = vi.hoisted(() => ({ granted: new Set<string>(), list: [] as unknown[] | Error }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, resource: string, action: string) => state.granted.has(resource + ":" + action) }));
vi.mock("@/server/esigning/list-company-envelope-choices", () => ({
  listCompanyEnvelopeChoices: async () => {
    if (state.list instanceof Error) throw state.list;
    return state.list;
  },
}));

const ctx = {} as Ctx;

describe("loadEnvelopeStageChoices", () => {
  beforeEach(() => {
    state.granted = new Set(["esigning:read", "esigning:create"]);
    state.list = [];
  });

  it("asks for a typed ID on an internal task", async () => {
    expect(await loadEnvelopeStageChoices(ctx, null)).toEqual({ envelopes: null, typedReason: "internal", startHref: undefined });
  });
  it("asks for a typed ID, with its own reason, without permission to read envelopes", async () => {
    state.granted = new Set(["esigning:create"]);
    expect((await loadEnvelopeStageChoices(ctx, { id: "c1" })).typedReason).toBe("no-access");
  });
  it("asks for a typed ID when the list cannot load", async () => {
    state.list = new Error("down");
    expect((await loadEnvelopeStageChoices(ctx, { id: "c1" })).typedReason).toBe("error");
  });
  it("lists the envelopes as readable labels", async () => {
    state.list = [{ id: "e1", title: "Loan agreement", status: "Sent" }];
    const choices = await loadEnvelopeStageChoices(ctx, { id: "c1" });
    expect(choices.envelopes).toEqual([{ value: "e1", label: "Loan agreement · Sent" }]);
    expect(choices.startHref).toBeUndefined();
  });
  it("links to start an envelope for the task company when there are none and the person may create", async () => {
    expect((await loadEnvelopeStageChoices(ctx, { id: "c 1" })).startHref).toBe("/documents/esigning/new?company=c%201");
  });
  it("brings Cancel back to the task the link was opened from", async () => {
    expect((await loadEnvelopeStageChoices(ctx, { id: "c1" }, "t1")).startHref).toBe("/documents/esigning/new?company=c1&back=%2Ftasks%2Ft1");
  });
  it("offers no link without permission to create", async () => {
    state.granted = new Set(["esigning:read"]);
    expect((await loadEnvelopeStageChoices(ctx, { id: "c1" })).startHref).toBeUndefined();
  });
});

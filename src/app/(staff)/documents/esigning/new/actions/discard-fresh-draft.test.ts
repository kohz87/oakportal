import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const discard = vi.hoisted(() => vi.fn());
vi.mock("@/server/esigning/discard-envelope-draft", () => ({ discardEnvelopeDraft: discard }));

import { discardFreshDraft } from "./discard-fresh-draft";

const ctx = {} as Ctx;

describe("discardFreshDraft", () => {
  it("keeps a draft that was not created by this request", async () => {
    discard.mockClear();
    expect(await discardFreshDraft(ctx, "e1", false)).toBe("e1");
    expect(discard).not.toHaveBeenCalled();
  });

  it("discards a draft created by this request and returns null", async () => {
    discard.mockClear();
    discard.mockResolvedValueOnce({ ok: true });
    expect(await discardFreshDraft(ctx, "e1", true)).toBeNull();
    expect(discard).toHaveBeenCalledWith(ctx, { envelopeId: "e1" });
  });

  it("keeps the id when the discard itself fails", async () => {
    discard.mockImplementationOnce(() => Promise.reject(new Error("boom")));
    expect(await discardFreshDraft(ctx, "e1", true)).toBe("e1");
  });
});

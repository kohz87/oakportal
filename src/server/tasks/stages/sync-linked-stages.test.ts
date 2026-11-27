import { describe, expect, it, vi } from "vitest";

const findMany = vi.hoisted(() => vi.fn());
const answered = vi.hoisted(() => vi.fn());
const complete = vi.hoisted(() => vi.fn());

vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ taskStage: { findMany } }) }));
vi.mock("@/lib/ctx/system-ctx", () => ({ makeSystemCtx: () => ({}) }));
vi.mock("./is-linked-record-answered", () => ({ isLinkedRecordAnswered: answered }));
vi.mock("./auto-complete-stage", () => ({ autoCompleteStage: complete }));

import { syncLinkedStages } from "./sync-linked-stages";

describe("syncLinkedStages", () => {
  it("goes on to the next stage when one stage throws", async () => {
    findMany.mockResolvedValue([
      { id: "s1", actionType: "FORM_REQUEST", linkedRecordId: "l1" },
      { id: "s2", actionType: "DOCUMENT_REQUEST", linkedRecordId: "r2" },
    ]);
    answered.mockRejectedValueOnce(new Error("lookup failed")).mockResolvedValueOnce(true);
    complete.mockResolvedValue(true);
    expect(await syncLinkedStages("ws1")).toBe(1);
    expect(complete).toHaveBeenCalledTimes(1);
    expect(complete).toHaveBeenCalledWith("ws1", "s2", "Stage sync", "DOCUMENT_REQUEST");
  });
});

import { describe, expect, it } from "vitest";
import { reconcileLiveSearch } from "./reconcile-live-search";

describe("reconcileLiveSearch", () => {
  it("shows what the address holds when nothing typed is waiting", () => {
    expect(reconcileLiveSearch({ urlText: "", typed: "acme", pendingEdit: false })).toEqual({ typed: "", reschedule: false });
  });
  it("keeps typing that is still waiting and applies it again on the new address", () => {
    expect(reconcileLiveSearch({ urlText: "old", typed: "acme", pendingEdit: true })).toEqual({ typed: "acme", reschedule: true });
  });
});

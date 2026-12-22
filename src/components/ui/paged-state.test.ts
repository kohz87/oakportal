import { describe, expect, it } from "vitest";
import { pagedState } from "./paged-state";

describe("pagedState", () => {
  it("keeps the page while the key is the same", () => {
    expect(pagedState({ page: 3, resetKey: "a" }, "a")).toEqual({ page: 3, resetKey: "a" });
  });
  it("goes to page 1 when the key changes, and stays there when the old key comes back", () => {
    const b = pagedState({ page: 3, resetKey: "a" }, "b");
    expect(b).toEqual({ page: 1, resetKey: "b" });
    expect(pagedState(b, "a")).toEqual({ page: 1, resetKey: "a" });
  });
});

import { describe, expect, it } from "vitest";
import { GraphError } from "@/lib/graph/graph-error";
import { isExpiredDelta } from "./is-expired-delta";

describe("isExpiredDelta", () => {
  it("is true for 410 and for a sync-state code", () => {
    expect(isExpiredDelta(new GraphError(410))).toBe(true);
    expect(isExpiredDelta(new GraphError(400, undefined, "syncStateNotFound"))).toBe(true);
  });

  it("is false for other failures", () => {
    expect(isExpiredDelta(new GraphError(403, undefined, "ErrorAccessDenied"))).toBe(false);
    expect(isExpiredDelta(new GraphError(500, undefined, "syncStateNotFound"))).toBe(false);
    expect(isExpiredDelta(new Error("x"))).toBe(false);
  });
});

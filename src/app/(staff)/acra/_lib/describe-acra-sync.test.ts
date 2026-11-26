import { describe, expect, it } from "vitest";
import { describeAcraSync } from "./describe-acra-sync";

describe("describeAcraSync", () => {
  it("says never synced when there is no state row", () => {
    expect(describeAcraSync(null)).toBe("Never synced");
  });

  it("says never synced when no sync has completed", () => {
    expect(describeAcraSync({ lastCompletedAt: null, entityCount: 0, lastError: null })).toBe("Never synced");
  });

  it("shows the completion time in Singapore and the entity count", () => {
    const state = { lastCompletedAt: new Date("2026-11-27T03:00:00+08:00"), entityCount: 412, lastError: null };
    expect(describeAcraSync(state)).toBe("Last synced 27 Nov 2026, 03:00 · 412 entities");
  });

  it("flags a failed last sync", () => {
    const state = { lastCompletedAt: new Date("2026-11-27T03:00:00+08:00"), entityCount: 412, lastError: "timeout" };
    expect(describeAcraSync(state)).toBe("Last synced 27 Nov 2026, 03:00 · 412 entities · last sync failed");
  });
});

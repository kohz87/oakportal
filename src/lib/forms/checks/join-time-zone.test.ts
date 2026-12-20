import { describe, expect, it } from "vitest";
import { joinTimeZone } from "./join-time-zone";

describe("joinTimeZone", () => {
  it("joins the time and zone", () => {
    expect(joinTimeZone("14:30", "Asia/Tokyo")).toBe("14:30 Asia/Tokyo");
  });

  it("gives blank text for a blank time", () => {
    expect(joinTimeZone("   ", "Asia/Tokyo")).toBe("");
  });

  it("uses Singapore when the zone is blank", () => {
    expect(joinTimeZone("09:05", " ")).toBe("09:05 Asia/Singapore");
  });
});

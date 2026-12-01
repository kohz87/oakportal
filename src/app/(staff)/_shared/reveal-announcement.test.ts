import { describe, expect, it } from "vitest";
import { revealAnnouncement } from "./reveal-announcement";

describe("revealAnnouncement", () => {
  it("is singular for one number", () => {
    expect(revealAnnouncement("shown", 1)).toBe("ID number shown. It hides again in 30 seconds.");
    expect(revealAnnouncement("hidden", 1)).toBe("ID number hidden.");
  });

  it("is plural for more than one", () => {
    expect(revealAnnouncement("shown", 2)).toBe("ID numbers shown. They hide again in 30 seconds.");
    expect(revealAnnouncement("hidden", 2)).toBe("ID numbers hidden.");
  });
});

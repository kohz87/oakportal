import { describe, expect, it } from "vitest";
import { movedPeopleText } from "./moved-people-text";

const text = (left: string[], joined: string[] = [], added: string[] = []) => movedPeopleText({ left, joined, added });

describe("movedPeopleText", () => {
  it("names each person once, and says nothing when nobody came or went", () => {
    expect(text([])).toBe("");
    expect(text(["ZZ Tan", "ZZ Tan"])).toBe("ZZ Tan is no longer listed for this company, so they were taken out of this letter.");
    expect(text(["ZZ Tan", "ZZ Lim", "ZZ Ong"])).toBe("ZZ Tan, ZZ Lim and ZZ Ong are no longer listed for this company, so they were taken out of this letter.");
  });
  it("names who joined in the same sentence, and who was added in one of their own", () => {
    expect(text([], ["ZZ Ong"])).toBe("ZZ Ong is now listed for this company but not in this letter.");
    expect(text(["ZZ Tan"], ["ZZ Ong", "ZZ Koh"])).toBe("ZZ Tan is no longer listed for this company, so they were taken out of this letter, and ZZ Ong and ZZ Koh are now listed but not in it.");
    expect(text(["ZZ Tan"], [], ["ZZ Ong"])).toBe("ZZ Tan is no longer listed for this company, so they were taken out of this letter. ZZ Ong was added to this letter.");
  });
});

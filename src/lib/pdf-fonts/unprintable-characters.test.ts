import { describe, expect, it } from "vitest";
import { unprintableCharacters } from "./unprintable-characters";

describe("unprintableCharacters", () => {
  it("finds nothing in the supported scripts", () => {
    for (const name of ["محمد علي", "அருண் குமார", "शर्मा", "陈伟明", "山田太郎", "Nguyễn Văn Ân", "Mohamed محمد 12"]) {
      expect(unprintableCharacters(name)).toEqual([]);
    }
  });

  it("lists each Korean syllable that no font prints, once", () => {
    expect(unprintableCharacters("김민 김")).toEqual(["김", "민"]);
  });

  it("finds a Thai name unprintable", () => {
    expect(unprintableCharacters("สมชาย").length).toBeGreaterThan(0);
  });

  it("reports an emoji and ignores ordinary spaces", () => {
    expect(unprintableCharacters("A 😀")).toEqual(["😀"]);
  });
});

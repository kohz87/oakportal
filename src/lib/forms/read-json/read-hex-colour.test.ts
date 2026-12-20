import { describe, expect, it } from "vitest";
import { readHexColour } from "@/lib/forms/read-json/read-hex-colour";

describe("readHexColour", () => {
  it.each([
    ["missing", undefined],
    ["a number", 5],
    ["a boolean", true],
    ["an array", []],
    ["null", null],
    ["a colour name", "red"],
    ["a hex without the hash", "abc"],
    ["a four digit hex", "#abcd"],
    ["a five digit hex", "#12345"],
    ["an empty string", ""],
  ])("gives null for %s", (_label, raw) => {
    expect(readHexColour(raw)).toBeNull();
  });

  it("widens a short hex to long and lower-cases it", () => {
    expect(readHexColour("#ABC")).toBe("#aabbcc");
  });

  it("lower-cases a long hex and trims it", () => {
    expect(readHexColour(" #1F3A5F ")).toBe("#1f3a5f");
  });

  it("gives an upper-cased long hex for the long form", () => {
    expect(readHexColour("#1f3a5f", "long")).toBe("#1F3A5F");
  });

  it("rejects a short hex in the long form", () => {
    expect(readHexColour("#abc", "long")).toBeNull();
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives null for %j", (raw) => {
    expect(readHexColour(raw, "long")).toBeNull();
  });
});

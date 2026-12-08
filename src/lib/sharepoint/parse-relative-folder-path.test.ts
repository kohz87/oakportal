import { describe, expect, it } from "vitest";
import { parseRelativeFolderPath } from "./parse-relative-folder-path";

describe("parseRelativeFolderPath", () => {
  it("splits a route into folders and trims each", () => {
    expect(parseRelativeFolderPath(" Meetings / AGM ")).toEqual(["Meetings", "AGM"]);
    expect(parseRelativeFolderPath("Deeds\\Transfers")).toEqual(["Deeds", "Transfers"]);
  });
  it("refuses blank, absolute, dot, empty-segment, forbidden-character and trailing-period routes", () => {
    for (const bad of [null, "", "  ", "/Deeds", "Deeds/", "C:\\Deeds", "https://x.example/a", "../Up", "A/./B", "A//B", "A?B", "A:B", "Deeds."]) {
      expect(parseRelativeFolderPath(bad)).toBeNull();
    }
  });
  it("refuses a segment SharePoint blocks by name", () => {
    for (const bad of ["CON", "Deeds/nul.txt", "desktop.ini", "A/_vti_x", "~$temp", "COM1"]) expect(parseRelativeFolderPath(bad)).toBeNull();
    expect(parseRelativeFolderPath("Console/Deeds")).toEqual(["Console", "Deeds"]);
  });
  it("refuses a segment over 255 or a path over 400 characters", () => {
    expect(parseRelativeFolderPath("a".repeat(256))).toBeNull();
    expect(parseRelativeFolderPath(Array(5).fill("a".repeat(100)).join("/"))).toBeNull();
  });
});

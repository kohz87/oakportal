import { describe, expect, it } from "vitest";
import { folderCountLine } from "./folder-count-line";

const folder = { kind: "folder" as const };
const pdf = { kind: "pdf" as const };

describe("folderCountLine", () => {
  it("counts the folders and PDFs when every item is on screen", () => {
    expect(folderCountLine([folder], 1)).toBe("1 folder");
    expect(folderCountLine([folder, folder, folder, pdf, pdf], 5)).toBe("3 folders, 2 PDFs");
    expect(folderCountLine([pdf], 1)).toBe("1 PDF");
  });

  it("says nothing is here for an empty folder", () => {
    expect(folderCountLine([], 0)).toBe("Nothing here.");
  });

  it("gives the total when only some items are on this page", () => {
    expect(folderCountLine(Array.from({ length: 10 }, () => pdf), 35)).toBe("35 items");
  });

  it("groups thousands, and adds a plus when the folder was only read up to the limit", () => {
    expect(folderCountLine([pdf], 1035)).toBe("1,035 items");
    expect(folderCountLine(Array.from({ length: 10 }, () => pdf), 5000, true)).toBe("5,000+ items");
  });
});

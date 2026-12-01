import { describe, expect, it } from "vitest";
import { viewerPages } from "./viewer-pages";

describe("viewerPages", () => {
  it("keeps the pages read from the file", () => {
    const read = [{ pageNumber: 1, text: "a" }, { pageNumber: 2, text: "b" }];
    expect(viewerPages(read, "PDF", 9)).toEqual(read);
  });
  it("falls back to the PDF's own pages when none were read", () => {
    expect(viewerPages([], "PDF", 3).map((page) => page.pageNumber)).toEqual([1, 2, 3]);
    expect(viewerPages([], "PDF", 0)).toEqual([]);
  });
  it("shows an image as one page and other files as none", () => {
    expect(viewerPages([], "PNG", 0)).toEqual([{ pageNumber: 1, text: null }]);
    expect(viewerPages([], "DOCX", 0)).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { readableFileTitle } from "./readable-file-title";

describe("readableFileTitle", () => {
  it("replaces a bare ID with a plain name, keeping the type", () => {
    expect(readableFileTitle("11a309b1-bfc4-4db8-9d3f-0a1b2c3d4e5f")).toBe("Unnamed file");
    expect(readableFileTitle("11a309b1-bfc4-4db8-9d3f-0a1b2c3d4e5f.pdf")).toBe("Unnamed PDF file");
  });
  it("keeps a real file name", () => {
    expect(readableFileTitle("Bank statement October.pdf")).toBe("Bank statement October.pdf");
  });
});

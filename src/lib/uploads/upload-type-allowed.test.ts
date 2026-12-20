import { describe, expect, it } from "vitest";
import { uploadTypeAllowed } from "./upload-type-allowed";

describe("uploadTypeAllowed", () => {
  it("allows the defaults and refuses HEIC and CSV when nothing is set", () => {
    expect(uploadTypeAllowed("application/pdf", null)).toBe(true);
    expect(uploadTypeAllowed("image/heic", null)).toBe(false);
    expect(uploadTypeAllowed("text/csv", null)).toBe(false);
  });

  it("allows HEIC through an alias entry in the list", () => {
    expect(uploadTypeAllowed("image/heic", ["application/pdf", "image/heif"])).toBe(true);
  });

  it("refuses a PDF when the list has only PNG", () => {
    expect(uploadTypeAllowed("application/pdf", ["image/png"])).toBe(false);
  });
});

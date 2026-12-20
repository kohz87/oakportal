import { describe, expect, it } from "vitest";
import { uploadAccept } from "./upload-accept";

describe("uploadAccept", () => {
  it("gives the five default extensions", () => {
    expect(uploadAccept(null)).toBe(".pdf,.png,.jpg,.jpeg,.docx,.xlsx");
  });

  it("gives the extension of one type", () => {
    expect(uploadAccept(["application/pdf"])).toBe(".pdf");
  });

  it("gives the HEIC extensions", () => {
    expect(uploadAccept(["image/heic"])).toBe(".heic,.heif");
  });

  it("gives the older Word and Excel and CSV extensions", () => {
    expect(uploadAccept(["application/msword", "application/vnd.ms-excel", "text/csv"])).toBe(".doc,.xls,.csv");
  });
});

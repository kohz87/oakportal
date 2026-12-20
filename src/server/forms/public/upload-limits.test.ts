import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { uploadLimits } from "./upload-limits";

describe("uploadLimits", () => {
  it("gives the defaults when nothing is set", () => {
    expect(uploadLimits(readFieldValidation({}))).toEqual({ maxBytes: 25 * 1024 * 1024, maxMb: 25, types: null, multiple: false, maxFiles: 1 });
  });

  it("uses a size within range", () => {
    expect(uploadLimits(readFieldValidation({ maxFileSizeMb: 10 })).maxMb).toBe(10);
  });

  it("holds an imported size above 25 MB to 25 MB", () => {
    expect(uploadLimits(readFieldValidation({ maxFileSizeMb: 50 })).maxMb).toBe(25);
  });

  it("uses 25 MB for zero or text sizes", () => {
    expect(uploadLimits({ ...readFieldValidation({}), maxFileSizeMb: 0 }).maxMb).toBe(25);
    expect(uploadLimits({ ...readFieldValidation({}), maxFileSizeMb: "x" as unknown as number }).maxMb).toBe(25);
  });

  it("allows several files up to 10", () => {
    expect(uploadLimits(readFieldValidation({ allowMultipleFiles: true }))).toMatchObject({ multiple: true, maxFiles: 10 });
  });

  it("gives null types when the list has only types that cannot be sniffed", () => {
    expect(uploadLimits(readFieldValidation({ allowedMimeTypes: ["video/mp4"] })).types).toBeNull();
  });

  it("keeps only the types that can be sniffed", () => {
    expect(uploadLimits(readFieldValidation({ allowedMimeTypes: ["application/pdf", "video/mp4"] })).types).toEqual(["application/pdf"]);
  });

  it("expands image/* to the image types", () => {
    expect(uploadLimits(readFieldValidation({ allowedMimeTypes: ["image/*"] })).types).toEqual(["image/png", "image/jpeg", "image/heic"]);
  });

  it("maps aliases to the canonical type", () => {
    expect(uploadLimits(readFieldValidation({ allowedMimeTypes: ["image/jpg", "image/heif"] })).types).toEqual(["image/jpeg", "image/heic"]);
  });
});

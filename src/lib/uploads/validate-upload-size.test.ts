import { describe, expect, it } from "vitest";
import { MAX_UPLOAD_BYTES } from "./max-upload-bytes";
import { validateUploadSize } from "./validate-upload-size";

describe("validateUploadSize", () => {
  it("accepts files up to 25 MB and refuses empty or larger ones", () => {
    expect(validateUploadSize(1)).toBe(true);
    expect(validateUploadSize(MAX_UPLOAD_BYTES)).toBe(true);
    expect(validateUploadSize(0)).toBe(false);
    expect(validateUploadSize(MAX_UPLOAD_BYTES + 1)).toBe(false);
  });
});

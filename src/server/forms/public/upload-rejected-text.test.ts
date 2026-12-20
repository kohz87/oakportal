import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { uploadLimits } from "./upload-limits";
import { uploadRejectedText } from "./upload-rejected-text";

describe("uploadRejectedText", () => {
  it("gives the default sentence for the default limits", () => {
    expect(uploadRejectedText(uploadLimits(readFieldValidation({})))).toBe("Upload a PDF, PNG, JPEG, DOCX or XLSX under 25 MB.");
  });

  it("names one type", () => {
    expect(uploadRejectedText(uploadLimits(readFieldValidation({ allowedMimeTypes: ["application/pdf"] })))).toBe("Upload a PDF file under 25 MB.");
  });

  it("names three types with commas and or", () => {
    const limits = uploadLimits(readFieldValidation({ allowedMimeTypes: ["application/pdf", "image/png", "image/jpeg"] }));
    expect(uploadRejectedText(limits)).toBe("Upload a PDF, PNG or JPEG file under 25 MB.");
  });

  it("states a size below the default", () => {
    const limits = uploadLimits(readFieldValidation({ maxFileSizeMb: 10, allowedMimeTypes: ["application/pdf", "image/jpeg"] }));
    expect(uploadRejectedText(limits)).toBe("Upload a PDF or JPEG file under 10 MB.");
  });
});

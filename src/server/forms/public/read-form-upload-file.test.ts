import { describe, expect, it } from "vitest";
import type { UploadLimits } from "./upload-limits";
import { uploadLimits } from "./upload-limits";
import { readFormUploadFile } from "./read-form-upload-file";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]);
const PDF = new TextEncoder().encode("%PDF-1.4\n%made-up\n");
const HEIC = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63, 0, 0, 0, 0, 0x6d, 0x69, 0x66, 0x31, 0x68, 0x65, 0x69, 0x63]);

const file = (bytes: Uint8Array, name: string) => new File([new Uint8Array(bytes).buffer], name, { type: "application/octet-stream" });
const defaults = uploadLimits(readFieldValidation({}));

describe("readFormUploadFile", () => {
  it("accepts a PNG under the default limits", async () => {
    const found = await readFormUploadFile(file(PNG, "photo.png"), defaults);
    expect(found).toMatchObject({ name: "photo.png", type: "image/png" });
  });

  it("refuses a file over the size limit", async () => {
    const tiny: UploadLimits = { maxBytes: 1, maxMb: 1, types: null, multiple: false, maxFiles: 1 };
    await expect(readFormUploadFile(file(PNG, "photo.png"), tiny)).rejects.toThrow("The file is larger than 1 MB.");
  });

  it("refuses HEIC under the defaults and accepts it when listed", async () => {
    await expect(readFormUploadFile(file(HEIC, "photo.heic"), defaults)).rejects.toThrow("Upload a PDF, PNG, JPEG, DOCX or XLSX under 25 MB.");
    const heic = uploadLimits(readFieldValidation({ allowedMimeTypes: ["image/heic"] }));
    expect(await readFormUploadFile(file(HEIC, "photo.heic"), heic)).toMatchObject({ type: "image/heic" });
  });

  it("refuses a PDF when only PNG is allowed", async () => {
    const png = uploadLimits(readFieldValidation({ allowedMimeTypes: ["image/png"] }));
    await expect(readFormUploadFile(file(PDF, "x.pdf"), png)).rejects.toThrow("Upload a PNG file under 25 MB.");
  });

  it("refuses an empty file", async () => {
    await expect(readFormUploadFile(file(new Uint8Array(0), "x.pdf"), defaults)).rejects.toThrow("Choose a file to upload.");
  });

  it("refuses a value that is not a file", async () => {
    await expect(readFormUploadFile("not a file", defaults)).rejects.toThrow("Choose a file to upload.");
  });
});

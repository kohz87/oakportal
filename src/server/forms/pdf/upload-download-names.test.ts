import { describe, expect, it } from "vitest";
import { responsePdfFileName } from "./response-pdf-file-name";
import { uploadDownloadNames } from "./upload-download-names";

const base = { formTitle: "ZZ Form", formSlug: "zz-form", submissionId: "abcdefghijklmnop12345678", submittedAt: new Date("2026-12-01T02:00:00Z"), answers: {} };
const names = (fileName: string, mimeType: string, template: string) =>
  uploadDownloadNames({ ...base, uploads: [{ uploadId: "u1", fieldKey: "passport", fileName, mimeType }], fieldTemplates: new Map([["passport", template]]) }).get("u1");

describe("upload download names", () => {
  it("keeps an upper-case extension, in lower case", () => {
    expect(names("IMG_0001.JPG", "image/jpeg", "[field_key]")).toBe("passport.jpg");
    expect(names("IMG_0001.JPG", "application/octet-stream", "[field_key]")).toBe("passport.jpg");
  });
  it("takes the extension from the file type when the stored name has none", () => {
    expect(names("scan", "application/pdf", "Doc-[field_key]")).toBe("Doc-passport.pdf");
  });
  it("does not double the extension when the template spells the file name out", () => {
    expect(names("scan.pdf", "application/pdf", "[original_filename]")).toBe("scan.pdf");
    expect(names("scan.pdf", "application/pdf", "[field_key].PDF")).toBe("passport.pdf");
  });
});

describe("ID numbers in file names", () => {
  it("are masked, kept or templated", () => {
    const out = uploadDownloadNames({
      ...base,
      uploads: [
        { uploadId: "u1", fieldKey: "other", fileName: "S1234567D passport.pdf", mimeType: "application/pdf" },
        { uploadId: "u2", fieldKey: "passport", fileName: "x.pdf", mimeType: "application/pdf" },
      ],
      fieldTemplates: new Map([["passport", "ID S1234567D"]]),
    });
    for (const name of out.values()) expect(name).not.toContain("S1234567D");
  });
});

describe("names that become equal once masked", () => {
  it("stay different", () => {
    const out = uploadDownloadNames({
      ...base,
      uploads: [
        { uploadId: "u1", fieldKey: null, fileName: "S1234567D scan.pdf", mimeType: "application/pdf" },
        { uploadId: "u2", fieldKey: null, fileName: "S9994567D scan.pdf", mimeType: "application/pdf" },
      ],
      fieldTemplates: new Map(),
    });
    expect(new Set([...out.values()].map((name) => name.toLowerCase())).size).toBe(2);
  });
});

describe("response PDF file name", () => {
  it("does not double .pdf when the template ends in it", () => {
    expect(responsePdfFileName({ ...base, template: "Answers-[form_slug].pdf" })).toBe("Answers-zz-form.pdf");
    expect(responsePdfFileName({ ...base, template: "Answers-[form_slug]" })).toBe("Answers-zz-form.pdf");
  });
});

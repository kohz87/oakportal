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

describe("a passport number after its label, now that colons leave file names", () => {
  it("is still masked, from a stored name or typed into the template", () => {
    for (const fileName of ["Passport No: X1234567.pdf", "Passport:X1234567.pdf", "Passport No:X1234567.pdf"]) {
      expect(names(fileName, "application/pdf", "[original_basename]")).not.toContain("X1234567");
    }
    expect(names("scan.pdf", "application/pdf", "Passport No: X1234567")).not.toContain("X1234567");
  });
});

describe("two files sent to a question with a set name", () => {
  it("are told apart with -2", () => {
    const uploads = ["a.pdf", "b.pdf"].map((fileName, index) => ({ uploadId: "u" + index, fieldKey: "passport", fileName, mimeType: "application/pdf" }));
    const out = uploadDownloadNames({ ...base, uploads, fieldTemplates: new Map([["passport", "Identification card"]]) });
    expect([...out.values()]).toEqual(["Identification card.pdf", "Identification card-2.pdf"]);
  });
});

describe("an ID number next to a character that leaves file names", () => {
  // Every character safeFileName drops: removing one must not glue the number to its neighbour before it is masked.
  const codes = [0x3c, 0x3e, 0x3a, 0x22, 0x2f, 0x5c, 0x7c, 0x3f, 0x2a, 0x7f, 0x061c, 0x200e, 0x200f];
  for (const [from, to] of [[0x00, 0x1f], [0x202a, 0x202e], [0x2066, 0x2069]] as const) for (let code = from; code <= to; code++) codes.push(code);
  const removed = codes.map((code) => String.fromCharCode(code));

  it("is masked, whether the pattern uses the file's name or comes out empty", () => {
    for (const c of removed) {
      for (const fileName of ["S1234567D" + c + "front.pdf", "1" + c + "S1234567D.pdf"]) {
        for (const template of ["ID [original_basename]", "[original_filename]", "[name]"]) {
          expect(names(fileName, "application/pdf", template), JSON.stringify([fileName, template])).not.toContain("S1234567D");
        }
      }
    }
  });

  it("is masked when the pattern puts a letter or digit right after the file's name", () => {
    for (const template of ["[original_basename][file_index]", "[original_basename]copy"]) {
      expect(names("S1234567D.pdf", "application/pdf", template)).not.toContain("S1234567D");
    }
  });

  it("is masked when the character splits the number", () => {
    expect(names("S12:34567D.pdf", "application/pdf", "[original_basename]")).not.toContain("S1234567D");
    expect(names("S12:34567D.pdf", "application/pdf", "[name]")).not.toContain("S1234567D");
  });
});

describe("an ID number split by a character that leaves file names, in an answer", () => {
  it("is masked in the response PDF's name", () => {
    expect(responsePdfFileName({ ...base, template: "[form_slug] [name]", answers: { name: "S12:34567D" } })).not.toContain("S1234567D");
  });
});

describe("an ID number split by a dropped character and followed by text", () => {
  // Regression: "S12:34567D:front.pdf" was saved as "S1234567Dfront.pdf".
  it("is masked in upload names and in the response PDF's name", () => {
    for (const c of [":", "/", "?", "\u200E", "\u0007"]) {
      const split = "S12" + c + "34567D" + c + "front";
      for (const template of ["[original_basename]", "[original_filename]", "[name]"]) expect(names(split + ".pdf", "application/pdf", template)).not.toContain("1234567");
      expect(responsePdfFileName({ ...base, template: "[name]", answers: { name: split } })).not.toContain("1234567");
    }
    expect(names("S12:34567D:front.pdf", "application/pdf", "[original_basename]")).toContain("front");
  });
  it("leaves an ordinary name alone", () => {
    expect(names("Lease 12:34 room 5.pdf", "application/pdf", "[original_basename]")).toBe("Lease 1234 room 5.pdf");
  });
});

import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkNricFin } from "@/lib/crypto/id-number/check-nric-fin";
import { exportFileName } from "@/server/forms/export/export-file-name";
import { maskSplitIdText } from "./mask-split-id-text";
import { responsePdfFileName } from "./response-pdf-file-name";
import { uploadDownloadNames } from "./upload-download-names";

const base = { formTitle: "ZZ UX TEST", formSlug: "zz-ux-test", submissionId: "abcdefghijklmnop12345678", submittedAt: new Date("2026-12-01T02:00:00Z"), answers: {} };
const upload = (fileName: string, template?: string, answers: Record<string, unknown> = {}) =>
  uploadDownloadNames({ ...base, answers, uploads: [{ uploadId: "u1", fieldKey: "id", fileName, mimeType: "application/pdf" }], fieldTemplates: new Map(template === undefined ? [] : [["id", template]]) }).get("u1")!;

// Every place a form's text becomes a file name.
const paths: Record<string, (text: string) => string> = {
  "stored name, no template": (text) => upload(text + ".pdf"),
  "stored name, no extension": (text) => upload(text),
  "[original_basename]": (text) => upload(text + ".pdf", "[original_basename]"),
  "[original_filename] with text around it": (text) => upload(text + ".pdf", "ID[original_filename]copy"),
  "an answer in an upload's name": (text) => upload("scan.pdf", "[name]", { name: text }),
  "typed into the template": (text) => upload("scan.pdf", text.replace(/[[\]]/g, "")),
  "an answer in the response PDF": (text) => responsePdfFileName({ ...base, template: "[name]", answers: { name: text } }),
  "the response PDF's template": (text) => responsePdfFileName({ ...base, template: text.replace(/[[\]]/g, "") }),
  "form title, response PDF without a template": (text) => responsePdfFileName({ ...base, formTitle: text, template: null }),
  "a saved draft's file": (text) => maskSplitIdText(text),
  "the responses export": (text) => exportFileName(text, base.submittedAt),
};

const dropped = [..."<>:\"/\\|?*", "\u0000", "\u0007", "\t", "\n", "\u001f", "\u007f", "\u061c", "\u200e", "\u200f", "\u202a", "\u202e", "\u2066", "\u2069"];
const spaces = [" ", "\u00a0", "\u2003", "\u202f", "\u3000", "\ufeff"];
const gap = fc.oneof({ weight: 2, arbitrary: fc.constant("") }, { weight: 1, arbitrary: fc.array(fc.constantFrom(...dropped, ...spaces), { minLength: 1, maxLength: 4 }).map((parts) => parts.join("")) });
const beside = fc.oneof(
  fc.constant(""),
  fc.string({ maxLength: 12 }),
  fc.array(fc.constantFrom(..."STFGMstfgmADad0123456789 -_.:/", "NRIC", "S1234567", "front"), { maxLength: 8 }).map((parts) => parts.join("")),
);
const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const digits = fc.stringMatching(/^[0-9]{7}$/);
// A made-up S, T, F or G number with the check letter such a number has.
const checkedNumber = fc.tuple(fc.constantFrom(..."STFG"), digits).map(([first, body]) => first + body + [...letters].find((letter) => checkNricFin(first + body + letter))!);
const mNumber = fc.tuple(digits, fc.constantFrom(..."JKLMNPQRTUWX")).map(([body, last]) => "M" + body + last);
const anyNumber = fc.tuple(fc.constantFrom(..."STFGM"), digits, fc.constantFrom(...letters)).map((parts) => parts.join(""));
const split = (number: fc.Arbitrary<string>) =>
  fc.record({ number, gaps: fc.array(gap, { minLength: 8, maxLength: 8 }), lower: fc.boolean() }).map(({ number: whole, gaps, lower }) => {
    const text = [...whole].map((char, index) => char + (gaps[index] ?? "")).join("");
    return { whole, gaps, text: lower ? text.toLowerCase() : text };
  });
// What is left to read once everything a file name drops, and every space, is out of the way.
const readable = (name: string) => [...name].filter((char) => !dropped.includes(char) && !/\s/.test(char)).join("").toUpperCase();

describe("no file name shows a full ID number", () => {
  for (const [label, name] of Object.entries(paths)) {
    it("however it is split and whatever stands beside it: " + label, () => {
      fc.assert(
        fc.property(split(checkedNumber), beside, beside, (id, before, after) => {
          expect(readable(name(before + id.text + after))).not.toContain(id.whole);
        }),
        { numRuns: 1500 },
      );
    });
  }

  it("an M number too, except where two words end and begin beside spaced digits, as in 'AGM 2026 001 notice'", () => {
    fc.assert(
      fc.property(split(mNumber), beside, beside, (id, before, after) => {
        fc.pre(!(/[a-z]$/i.test(before) && /^[a-z0-9]/i.test(after) && /\s/.test(id.gaps[0]!) && /\s/.test(id.gaps[7]!)));
        for (const name of Object.values(paths)) expect(readable(name(before + id.text + after))).not.toContain(id.whole);
      }),
      { numRuns: 1500 },
    );
  });

  it("a number whose check letter is wrong, when it stands by itself", () => {
    fc.assert(
      fc.property(split(anyNumber), fc.constantFrom("", "ID ", "NRIC:", "scan_", "(", "\u200e"), fc.constantFrom("", " front", ":front", "_front", ")", "-1"), (id, before, after) => {
        for (const name of Object.values(paths)) expect(readable(name(before + id.text + after))).not.toContain(id.whole);
      }),
      { numRuns: 1500 },
    );
  });

  it("the two names the review found", () => {
    expect(upload("NRICS12:34567D:front.pdf", "[original_basename]")).toBe("NRICS••••567Dfront.pdf");
    expect(upload("S12: 34567D.pdf", "[original_basename]")).toBe("S••••567D.pdf");
    expect(upload("S12: 34567D.pdf")).toBe("S••••567D.pdf");
  });

  it("two numbers that share a letter, and one split by a character nobody sees", () => {
    expect(maskSplitIdText("S1234567S1234567D")).not.toMatch(/S1234567/);
    expect(maskSplitIdText("S1234\u200b567D")).toBe("S••••567D");
  });
});

describe("ordinary names stay as they are", () => {
  const ordinary = [
    "Lease 12-34 room 5.pdf", "IMG_20261222_101530.jpg", "Statements 2026 001 final.pdf", "AGM 2026 001 notice.pdf", "AGM 2026001 Final.pdf", "AGM 1 12 2026 minutes.pdf",
    "Invoices 2026-12-22 (3).xlsx", "UEN 202612345K.pdf", "GST F5 30 06 26 amended.pdf", "Form 45 12345 signed.pdf", "f47ac10b-58cc-4372-a567-0e02b2c3d479.png",
    "4f1234567ab2c3d4e5f60718293a4b5c.pdf", "Bank statement Jan 2026.pdf", "Tel 6123 4567 Kopi Lane.pdf", "银行对账单 Kopi Lane.pdf", "Q1 accounts, 31 Dec 2026.docx",
  ];
  it("on each path that keeps the text", () => {
    for (const name of ordinary) {
      expect(maskSplitIdText(name)).toBe(name);
      expect(upload(name)).toBe(name);
      const stem = name.slice(0, name.lastIndexOf("."));
      expect(responsePdfFileName({ ...base, template: "[name]", answers: { name: stem } })).toBe(stem + ".pdf");
    }
  });
  it("for any text that has no letter, seven digits and a letter in it", () => {
    fc.assert(
      fc.property(fc.oneof(fc.string({ maxLength: 40 }), beside, fc.array(fc.constantFrom("Statements", "AGM", " ", "2026", "12", "1", "-", "final", "draft", ".pdf"), { maxLength: 10 }).map((parts) => parts.join(""))), (text) => {
        fc.pre(!/[STFGM]-?\d{7}-?[A-Z]/.test(readable(text)) && !/passport/i.test(text));
        expect(maskSplitIdText(text)).toBe(text);
      }),
      { numRuns: 3000 },
    );
  });
});

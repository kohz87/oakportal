import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { fileInputName } from "./file-input-name";
import type { PublicFormField } from "./public-form-view";
import { readAttachedUploads } from "./read-attached-uploads";

const PDF = "%PDF-1.4\n" + "x".repeat(40);
const pdf = (name: string) => new File([PDF], name);

function fileField(rules: Record<string, unknown>): PublicFormField {
  return { id: "docs", key: "docs", type: "FILE_UPLOAD", label: "Docs", helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [], validation: readFieldValidation(rules) };
}

function post(...files: File[]): FormData {
  const form = new FormData();
  for (const file of files) form.append(fileInputName("docs"), file);
  return form;
}

describe("readAttachedUploads", () => {
  it("takes one file for a question that sets nothing, and refuses two", async () => {
    expect((await readAttachedUploads(post(pdf("a.pdf")), [fileField({})], null)).uploads).toHaveLength(1);
    const two = await readAttachedUploads(post(pdf("a.pdf"), pdf("b.pdf")), [fileField({})], null);
    expect(two.uploads).toHaveLength(0);
    expect(two.rejected).toEqual(["docs"]);
  });
  it("takes several files when the question allows them, up to ten counting the files already kept", async () => {
    const several = fileField({ allowMultipleFiles: true });
    expect((await readAttachedUploads(post(pdf("a.pdf"), pdf("b.pdf"), pdf("c.pdf")), [several], null)).uploads).toHaveLength(3);
    const over = await readAttachedUploads(post(pdf("a.pdf"), pdf("b.pdf")), [several], null, { docs: 9 });
    expect(over.rejected).toEqual(["docs"]);
  });
  it("holds each file to the question's size and types, and rejects the whole question when one fails", async () => {
    const small = fileField({ maxFileSizeMb: 1, allowMultipleFiles: true, allowedMimeTypes: ["application/pdf"] });
    const big = new File([PDF + "y".repeat(2 * 1024 * 1024)], "big.pdf");
    const result = await readAttachedUploads(post(pdf("a.pdf"), big), [small], null);
    expect(result.uploads).toHaveLength(0);
    expect(result.rejected).toEqual(["docs"]);
  });
});

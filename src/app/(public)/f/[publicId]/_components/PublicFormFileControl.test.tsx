import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { DraftUpload } from "@/server/forms/public/load-draft-uploads";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { uploadLimits } from "@/server/forms/public/upload-limits";
import { PublicFormFileControl } from "./PublicFormFileControl";

const aria = { "aria-invalid": undefined, "aria-describedby": undefined } as never;
const field: PublicFormField = { id: "d", key: "docs", type: "FILE_UPLOAD", label: "Docs", helpText: null, placeholder: null, isRequired: true, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [] };
const ONE: DraftUpload = { uploadId: "1", fieldKey: "docs", fileId: "f1", name: "one.pdf", sizeBytes: 2_200_000 };
const TWO: DraftUpload = { uploadId: "2", fieldKey: "docs", fileId: "f2", name: "two.pdf", sizeBytes: 2_200_000 };

function render(rules: Record<string, unknown>, uploads: DraftUpload[] = []): string {
  const limits = uploadLimits(readFieldValidation(rules));
  return renderToStaticMarkup(<PublicFormFileControl field={field} uploads={uploads} limits={limits} uploadUrl="/f/x/upload" removeUrl="/f/x/remove-file" id="pub-docs" aria={aria} />);
}

describe("PublicFormFileControl", () => {
  it("shows the old default: five types, 25 MB, one file", () => {
    const html = render({});
    expect(html).toContain("PDF, PNG, JPEG, DOCX or XLSX, up to 25 MB.");
    expect(html).toContain('accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx"');
    expect(html).not.toContain("multiple");
    expect(html).toContain("Upload this file");
  });
  it("takes several files of the listed types, with the size each", () => {
    const html = render({ allowMultipleFiles: true, maxFileSizeMb: 10, allowedMimeTypes: ["application/pdf"] });
    expect(html).toContain("multiple");
    expect(html).toContain('accept=".pdf"');
    expect(html).toContain("up to 10 MB each");
    expect(html).toContain("Upload these files");
  });
  it("lists each kept file with its name, size and a Remove button that works without script", () => {
    const html = render({ allowMultipleFiles: true }, [ONE, TWO]);
    expect(html).toContain("one.pdf");
    expect(html).toContain("two.pdf");
    expect(html.match(/name="removeUpload"/g)).toHaveLength(2);
    expect(html).toContain('formAction="/f/x/remove-file"');
    expect(html).toContain("formNoValidate");
    expect(html).not.toContain("onClick");
  });
  it("is no longer required once a file is kept", () => {
    expect(render({})).toContain("required");
    expect(render({}, [ONE])).not.toContain("required");
  });
});

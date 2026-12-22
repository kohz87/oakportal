import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { RulesUploadFields } from "./RulesUploadFields";

describe("RulesUploadFields", () => {
  it("keeps the file types and their heading close together", () => {
    const out = renderToStaticMarkup(<RulesUploadFields rules={readFieldValidation({})} />);
    expect(out).toContain('<div class="stack tight"><p class="label">Accepted file types</p>');
  });

  it("holds an imported 50 MB limit to 25 MB with a note", () => {
    const out = renderToStaticMarkup(<RulesUploadFields rules={readFieldValidation({ maxFileSizeMb: 50 })} />);
    expect(out).toContain('value="50"');
    expect(out).toContain("Oakportal holds this question to 25 MB.");
  });

  it("keeps a stored type the editor does not offer as a hidden field", () => {
    const out = renderToStaticMarkup(<RulesUploadFields rules={readFieldValidation({ allowedMimeTypes: ["application/pdf", "video/mp4"] })} />);
    expect(out).toContain('name="kept-type" value="video/mp4"');
    expect(out).toContain('name="rule-type:application/pdf"');
  });
});

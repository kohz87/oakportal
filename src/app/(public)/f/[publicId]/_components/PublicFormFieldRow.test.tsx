import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormFieldRow } from "./PublicFormFieldRow";

const field: PublicFormField = {
  id: "f1", key: "legal_name", type: "SHORT_TEXT", label: "Legal name", helpText: null, placeholder: null, isRequired: true,
  hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [],
};

function html(error: string | null, focusFirst = false): string {
  return renderToStaticMarkup(
    <PublicFormFieldRow field={field} value="" storedName={null} uploadUrl="/f/x/upload" error={error} focusFirst={focusFirst} />,
  );
}

describe("PublicFormFieldRow errors", () => {
  it("marks the control and shows the message under it", () => {
    const out = html("This question is required.");
    expect(out).toContain('aria-invalid="true"');
    expect(out).toContain('aria-describedby="pf-legal_name-error"');
    expect(out).toContain('id="pf-legal_name-error"');
    expect(out).toContain("This question is required.");
  });
  it("leaves a good question unmarked", () => {
    const out = html(null);
    expect(out).not.toContain("aria-invalid");
    expect(out).not.toContain("-error");
  });
});

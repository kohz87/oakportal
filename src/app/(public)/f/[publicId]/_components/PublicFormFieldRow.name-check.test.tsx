import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormFieldRow } from "./PublicFormFieldRow";

// The real control is a client component; here it only reports the address it was given.
vi.mock("./PublicFormNameCheckControl", () => ({
  PublicFormNameCheckControl: (props: { checkUrl?: string }) => <i data-check-url={props.checkUrl ?? "none"} />,
}));

const field = {
  id: "q", key: "q", type: "COMPANY_NAME_CHECK", label: "Name", helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false,
  isIdNumber: false, condition: null, options: [], inputType: null, validation: readFieldValidation({}),
} as PublicFormField;

describe("PublicFormFieldRow with a company name question", () => {
  it("passes the staff preview down, so the preview gets no check address", () => {
    const html = renderToStaticMarkup(<PublicFormFieldRow field={field} value="" uploadUrl="/f/x/upload" today="2026-12-22" preview />);
    expect(html).toContain('data-check-url="none"');
  });
  it("gives the public form the check address", () => {
    const html = renderToStaticMarkup(<PublicFormFieldRow field={field} value="" uploadUrl="/f/x/upload" today="2026-12-22" />);
    expect(html).toContain('data-check-url="/f/x/name-check"');
  });
});

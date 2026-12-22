import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormControl } from "./PublicFormControl";

// The real control is a client component; here it only reports the address it was given.
vi.mock("./PublicFormNameCheckControl", () => ({
  PublicFormNameCheckControl: (props: { checkUrl?: string }) => <i data-check-url={props.checkUrl ?? "none"} />,
}));

const aria = { "aria-invalid": undefined, "aria-describedby": undefined } as never;
const field = {
  id: "q", key: "q", type: "COMPANY_NAME_CHECK", label: "Name", helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false,
  isIdNumber: false, condition: null, options: [], inputType: null, validation: readFieldValidation({}),
} as PublicFormField;

function render(preview: boolean): string {
  return renderToStaticMarkup(<PublicFormControl field={field} value="" uploads={[]} uploadUrl="/f/x/upload" id="pub-q" aria={aria} preview={preview} />);
}

describe("PublicFormControl company name check", () => {
  it("draws the name check, pointed at this form's name-check route", () => {
    expect(render(false)).toContain('data-check-url="/f/x/name-check"');
  });
  it("gives the staff preview no route, so a preview never makes a real check", () => {
    expect(render(true)).toContain('data-check-url="none"');
  });
});

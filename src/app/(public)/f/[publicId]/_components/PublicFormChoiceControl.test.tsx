// Imported choices render with their own wording; a required multiple-choice option is ticked and cannot be unticked.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormChoiceControl } from "./PublicFormChoiceControl";

function field(type: string, options: PublicFormField["options"]): PublicFormField {
  return {
    id: "f1", key: "matters", type, label: "Matters", helpText: null, placeholder: null, isRequired: true,
    hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options,
  };
}

describe("PublicFormChoiceControl with imported choices", () => {
  it("shows the label and the stored value of each choice", () => {
    const out = renderToStaticMarkup(
      <PublicFormChoiceControl
        field={field("SINGLE_CHOICE", [
          { label: "I confirm the details are correct", value: "Yes" },
          { label: "I do not confirm", value: "No" },
        ])}
        chosen={[]}
        aria={{}}
      />,
    );
    expect(out).toContain("I confirm the details are correct");
    expect(out).toContain('value="Yes"');
    expect(out).toContain("I do not confirm");
    expect(out).toContain('value="No"');
  });

  it("ticks, disables and marks a required multiple-choice option", () => {
    const out = renderToStaticMarkup(
      <PublicFormChoiceControl
        field={field("MULTIPLE_CHOICE", [{ label: "Adopt the statements", value: "adopt", requiredSelected: true }])}
        chosen={[]}
        aria={{}}
      />,
    );
    expect(out).toContain("checked");
    expect(out).toContain("disabled");
    expect(out).toContain("(Required)");
  });

  it("ticks only the chosen option", () => {
    const out = renderToStaticMarkup(
      <PublicFormChoiceControl
        field={field("MULTIPLE_CHOICE", [
          { label: "Adopt the statements", value: "adopt" },
          { label: "Declare a dividend", value: "dividend" },
        ])}
        chosen={["dividend"]}
        aria={{}}
      />,
    );
    expect(out.match(/checked/g)).toHaveLength(1);
  });
});

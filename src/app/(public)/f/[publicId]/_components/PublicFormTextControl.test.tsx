import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormTextControl } from "./PublicFormTextControl";

const field = (over: Partial<PublicFormField>): PublicFormField =>
  ({ id: "x", key: "pid", type: "SHORT_TEXT", label: "Passport/FIN/NRIC number", helpText: null, placeholder: null, isRequired: true, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [], ...over }) as PublicFormField;

describe("PublicFormTextControl", () => {
  it("asks the browser not to fill in an ID number", () => {
    const html = renderToStaticMarkup(<PublicFormTextControl field={field({ isIdNumber: true })} value="" id="f-pid" aria={{}} />);
    expect(html).toContain('autoComplete="off"');
    expect(html).toContain('name="answer:pid"');
  });
  it("leaves an ordinary text box as it was", () => {
    const html = renderToStaticMarkup(<PublicFormTextControl field={field({ label: "Name" })} value="" id="f-pid" aria={{}} />);
    expect(html).not.toContain('autoComplete="off"');
  });
});

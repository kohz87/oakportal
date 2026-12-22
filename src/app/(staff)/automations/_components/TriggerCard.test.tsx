import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TriggerCard } from "./TriggerCard";

const render = (savedFormTitle: string | null, forms: { id: string; title: string }[]) =>
  renderToStaticMarkup(<TriggerCard trigger="FORM_SUBMITTED" formId="f1" savedFormTitle={savedFormTitle} forms={forms} readOnly onChange={() => undefined} />);

describe("TriggerCard form choice", () => {
  it("shows the saved form's title to a viewer who has no list of forms", () => {
    expect(render("ZZ UX TEST form", [])).toMatch(/<option value="f1" selected="">ZZ UX TEST form<\/option>/);
  });

  it("says the form is in the recycle bin when it is not listed and has no title", () => {
    expect(render(null, [{ id: "f2", title: "ZZ UX TEST other" }])).toMatch(/<option value="f1" selected="">A form in the recycle bin<\/option>/);
  });

  it("lists the form once when it is among the choices", () => {
    expect(render("ZZ UX TEST form", [{ id: "f1", title: "ZZ UX TEST form" }]).match(/value="f1"/g)).toHaveLength(1);
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FORM_STATUS_LABEL } from "@/app/(staff)/documents/forms/_lib/form-status-tone";
import { FormChoiceField } from "./FormChoiceField";

describe("FormChoiceField", () => {
  it("keeps the saved choice selected while the list is still loading", () => {
    const html = renderToStaticMarkup(<FormChoiceField forms={null} savedId="f2" />);
    expect(html).toContain('<option value="f2" selected="">Saved form</option>');
  });

  it("labels each form with its status and date, and keeps a saved draft selected", () => {
    const updatedAt = new Date("2026-12-01T04:00:00Z");
    const forms = [
      { id: "p1", label: "Annual return", status: "PUBLISHED" as const, updatedAt },
      { id: "d1", label: "Annual return", status: "DRAFT" as const, updatedAt },
    ];
    const html = renderToStaticMarkup(<FormChoiceField forms={forms} savedId="d1" />);
    expect(html).toContain("Annual return · " + FORM_STATUS_LABEL.DRAFT + " · updated 1 Dec 2026");
    expect(html).toContain('<option value="d1" selected="">');
  });

  it("says a saved form is no longer available when it is not in the list", () => {
    const html = renderToStaticMarkup(<FormChoiceField forms={[]} savedId="gone" />);
    expect(html).toContain("Saved form (no longer available)");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ExtendDraftButton } from "./ExtendDraftButton";
vi.mock("../actions/extend-form-draft-action", () => ({ extendFormDraftAction: async () => ({ ok: true }) }));

describe("ExtendDraftButton", () => {
  it("renders the Extend button, and the dialog stays closed until it is used", () => {
    const html = renderToStaticMarkup(<ExtendDraftButton formId="f1" draftId="d1" currentExpiresOn="2027-01-15" />);
    expect(html).toContain("Extend...");
    expect(html).not.toContain("Why are you extending it?");
  });

  it("uses no native date input (the app's date box is used instead)", () => {
    const html = renderToStaticMarkup(<ExtendDraftButton formId="f1" draftId="d1" currentExpiresOn="2027-01-15" />);
    expect(html).not.toContain('type="date"');
  });
});

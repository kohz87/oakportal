import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions/save-specimen-action", () => ({ saveSpecimenAction: async () => ({ ok: true }) }));
vi.mock("@/app/(staff)/_shared/use-saved-toast", () => ({ useSavedToast: () => {} }));

import { TypedSignatureForm } from "./TypedSignatureForm";

// The Preview label sits above the typed preview it names.
describe("TypedSignatureForm", () => {
  it("puts the Preview label above the preview", () => {
    const html = renderToStaticMarkup(<TypedSignatureForm initialName="ZZ Test" />);
    expect(html.indexOf(">Preview<")).toBeGreaterThan(-1);
    expect(html.indexOf(">Preview<")).toBeLessThan(html.indexOf("spec-preview"));
  });
});

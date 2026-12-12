import { describe, expect, it } from "vitest";
import { envelopeHref } from "./envelope-href";

describe("envelopeHref", () => {
  const editorsDraft = { id: "e1", opensWizard: true };
  const other = { id: "e1", opensWizard: false };

  it("opens a draft in the wizard, from the plain list", () => {
    expect(envelopeHref(editorsDraft, "/documents/esigning")).toBe("/documents/esigning/new?envelope=e1");
  });

  it("keeps a draft's return address when the list has a tab", () => {
    expect(envelopeHref(editorsDraft, "/documents/esigning?tab=draft")).toBe(
      "/documents/esigning/new?envelope=e1&back=%2Fdocuments%2Fesigning%3Ftab%3Ddraft",
    );
  });

  it("opens anything else on its own page, a reader's draft included, with a way back", () => {
    expect(envelopeHref(other, "/documents/esigning?tab=wait")).toBe("/documents/esigning/e1?back=%2Fdocuments%2Fesigning%3Ftab%3Dwait");
  });
});

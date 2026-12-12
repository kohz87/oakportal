import { describe, expect, it } from "vitest";
import { envelopeRowAction } from "./envelope-row-action";

describe("envelopeRowAction", () => {
  it("continues a draft that opens the wizard", () => {
    expect(envelopeRowAction("DRAFT", true, true, false)).toBe("continue");
  });

  it("views a draft that does not, even for a person who may edit", () => {
    expect(envelopeRowAction("DRAFT", false, true, false)).toBe("view");
    expect(envelopeRowAction("DRAFT", false, false, false)).toBe("view");
  });

  it("reminds an open envelope someone can be reminded on, for a person who may edit", () => {
    expect(envelopeRowAction("SENT", false, true, true)).toBe("remind");
    expect(envelopeRowAction("IN_PROGRESS", false, true, true)).toBe("remind");
  });

  it("views an open envelope with nobody to remind, or for a person without the right", () => {
    expect(envelopeRowAction("SENT", false, true, false)).toBe("view");
    expect(envelopeRowAction("SENT", false, false, true)).toBe("view");
    expect(envelopeRowAction("IN_PROGRESS", false, false, true)).toBe("view");
  });

  it("views a finished envelope, even when a reminder could be sent", () => {
    for (const status of ["COMPLETED", "VOIDED", "DECLINED", "EXPIRED"]) {
      expect(envelopeRowAction(status, false, true, true)).toBe("view");
    }
  });
});

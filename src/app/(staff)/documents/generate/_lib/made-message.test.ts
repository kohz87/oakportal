import { describe, expect, it } from "vitest";
import { HIDDEN_CONTACT_KEY } from "@/lib/templates/hidden-contact-key";
import { leftBlankText } from "./left-blank-text";
import { madeMessage } from "./made-message";

describe("what the line of a document that was made says", () => {
  it("tells what has to be filled apart from what is left blank", () => {
    expect(madeMessage({ missing: [], blank: [], needs: [], message: "" })).toBe("");
    expect(madeMessage({ missing: [], blank: ["shareholder.address"], needs: [], message: "" })).toBe("Left blank: Shareholder address");
    expect(madeMessage({ missing: [{ key: "new.name", label: "New director" }, { key: "bank", label: "Bank" }], blank: ["director.address", "director.nationality"], needs: [], message: "ZZ note." })).toBe("Missing: New director, Bank. Left blank: Director address, Director nationality. ZZ note.");
  });

  // Regression: a field that was renamed was still told under its first name.
  it("calls a field somebody made as they do", () => {
    expect(madeMessage({ missing: [], blank: ["item.zz_part", "director.address"], names: { "item.zz_part": "Shares lent" }, needs: [], message: "" })).toBe("Left blank: Shares lent, Director address");
  });

  // Regression: a draft made with nobody listed was said to be made, and nothing more.
  it("names what else is not complete", () => {
    expect(madeMessage({ missing: [], blank: [], needs: ["Nobody is listed under Secretary.", "Resolution “ZZ” has no wording."], message: "" })).toBe("Nobody is listed under Secretary. Resolution “ZZ” has no wording");
  });

  it("names each detail once, a question about each person by its own name, and no detail of a contact to somebody who may not read them", () => {
    expect(leftBlankText(["signer.phone", "signer.phoneAfterEmail", "item.shares", HIDDEN_CONTACT_KEY])).toBe("Signer phone, Shares, a contact detail");
  });
});

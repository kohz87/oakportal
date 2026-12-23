import { describe, expect, it } from "vitest";
import { HIDDEN_CONTACT_KEY } from "@/lib/templates/hidden-contact-key";
import { leftBlankText } from "./left-blank-text";
import { madeMessage } from "./made-message";

describe("what the line of a document that was made says", () => {
  it("tells what has to be filled apart from what is left blank", () => {
    expect(madeMessage({ missing: [], blank: [], message: "" })).toBe("");
    expect(madeMessage({ missing: [], blank: ["shareholder.address"], message: "" })).toBe("Left blank: Shareholder address");
    expect(madeMessage({ missing: [{ key: "new.name", label: "New director" }, { key: "bank", label: "Bank" }], blank: ["director.address", "director.nationality"], message: "ZZ note." })).toBe("Missing: New director, Bank. Left blank: Director address, Director nationality. ZZ note.");
  });

  it("names each detail once, a question about each person by its own name, and no detail of a contact to somebody who may not read them", () => {
    expect(leftBlankText(["signer.phone", "signer.phoneAfterEmail", "item.shares", HIDDEN_CONTACT_KEY])).toBe("Signer phone, Shares, a contact detail");
  });
});

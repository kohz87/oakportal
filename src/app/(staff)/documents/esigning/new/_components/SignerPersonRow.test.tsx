import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SignerSource } from "../_lib/signer-source-types";
import { SignerPersonRow } from "./SignerPersonRow";

vi.mock("../actions/save-signer-email-action", () => ({ saveSignerEmailAction: async () => ({ ok: true }) }));
vi.mock("../actions/save-signer-contact-action", () => ({ saveSignerContactAction: async () => ({ ok: true }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));

const base: SignerSource = {
  key: "c1",
  name: "Mei Ling Tan",
  role: "Director",
  email: "",
  address: "",
  contactId: "contact-1",
  officerId: null,
};

function render(person: Partial<SignerSource>, added = false, canLinkOfficer = false) {
  return renderToStaticMarkup(
    <SignerPersonRow
      person={{ ...base, ...person }}
      showRole
      added={added}
      canLinkOfficer={canLinkOfficer}
      whyNot={() => null}
      onAdd={() => undefined}
      onPending={() => undefined}
    />,
  );
}

describe("SignerPersonRow", () => {
  it("with an email shows it and no email input", () => {
    const markup = render({ email: "mei.ling@kopi.example" });
    expect(markup).toContain("mei.ling@kopi.example");
    expect(markup).toContain("Add as signer");
    expect(markup).not.toContain('type="email"');
  });

  it("a contact without an email gets an email input and a Save to Contacts box", () => {
    const markup = render({ email: "", contactId: "contact-1" });
    expect(markup).toContain('aria-label="Email for Mei Ling Tan"');
    expect(markup).toContain("Save to Contacts");
    expect(markup).toContain("No email");
  });

  it("an officer without a contact, without the permission to link, gets the sentence and no Save to Contacts box", () => {
    const markup = render({ email: "", contactId: null, officerId: "officer-1" });
    expect(markup).toContain('aria-label="Email for Mei Ling Tan"');
    expect(markup).toContain("No contact record, so this email is used on this envelope only.");
    expect(markup).not.toContain("Save to Contacts");
  });

  it("an officer without a contact gets a ticked Save to Contacts box in place of the sentence", () => {
    const markup = render({ contactId: null, officerId: "officer-1" }, false, true);
    expect(markup).toMatch(/<input type="checkbox" checked=""\/>Save to Contacts/);
    expect(markup).not.toContain("No contact record");
  });

  it("an officer that is a company keeps the sentence and gets no box", () => {
    const markup = render({ contactId: null, officerId: "officer-1", isCompany: true }, false, true);
    expect(markup).toContain("No contact record, so this email is used on this envelope only.");
    expect(markup).not.toContain("Save to Contacts");
  });

  it("an added person shows a disabled Added button", () => {
    const markup = render({ email: "mei.ling@kopi.example" }, true);
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>[\s\S]*?Added/);
    expect(markup).not.toContain("Add as signer");
  });
});

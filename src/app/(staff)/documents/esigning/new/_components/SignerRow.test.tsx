import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { WizardSigner } from "../_lib/wizard-types";
import { SignerRow } from "./SignerRow";

vi.mock("../actions/update-signer-contact-action", () => ({ updateSignerContactAction: async () => ({ ok: true }) }));
vi.mock("../actions/save-signer-contact-action", () => ({ saveSignerContactAction: async () => ({ ok: true }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));

const signer: WizardSigner = {
  id: "s1",
  name: "ZZ UX TEST Mei Ling",
  role: "Director",
  email: "mei.ling@kopi.example",
  address: "1 Made-up Road",
  contactId: "contact-1",
  officerId: null,
  group: "A",
};

function render(patch: Partial<WizardSigner>, index: number, count: number, order: "Parallel" | "Sequential" = "Sequential", emailCompany?: string) {
  return renderToStaticMarkup(
    <SignerRow
      signer={{ ...signer, ...patch }}
      index={index}
      count={count}
      colour="var(--signer-0)"
      order={order}
      others={[]}
      onGroup={() => undefined}
      onMove={() => undefined}
      onEdit={() => undefined}
      onRemove={() => undefined}
      onPending={() => undefined}
      emailCompany={emailCompany}
      edit={{ companyId: null, myEmail: "", person: null, loading: false, listFailed: false, canSaveContact: true, canUpdateContact: true, canLinkOfficer: true, canReadContacts: true, signerContactIds: [], onSaved: () => undefined }}
    />,
  );
}

describe("SignerRow", () => {
  it("shows the name, role and email", () => {
    const markup = render({}, 0, 2);
    expect(markup).toContain("ZZ UX TEST Mei Ling");
    expect(markup).toContain("Director");
    expect(markup).toContain("mei.ling@kopi.example");
  });

  it("says the email is missing and how to add it, with no inline box", () => {
    const markup = render({ email: "" }, 0, 1);
    expect(markup).toContain("No email. Use Edit to add one.");
    expect(markup).not.toContain("<input");
    expect(markup).not.toContain("Add email");
  });

  it("marks an email the contact keeps for another company", () => {
    expect(render({}, 0, 1, "Parallel", "ZZ UX TEST Harbour")).toContain("This email is kept for ZZ UX TEST Harbour");
    expect(render({}, 0, 1)).not.toContain("kept for");
  });

  it("never shows the address or any link wording", () => {
    const markup = render({}, 0, 2);
    expect(markup).not.toContain("1 Made-up Road");
    expect(markup.toLowerCase()).not.toContain("link");
  });

  it("in sequential order shows Up and Down with arrow icons and screen-reader labels, with the ends disabled", () => {
    const button = (markup: string, label: string) => markup.match(new RegExp('<button[^>]*aria-label="' + label + ': ZZ UX TEST Mei Ling"[^>]*>'))![0];
    const first = render({}, 0, 2);
    expect(first).toMatch(/<svg[\s\S]*?<\/svg>Up<\/button>/);
    expect(first).toMatch(/<svg[\s\S]*?<\/svg>Down<\/button>/);
    expect(first).not.toMatch(/Earlier|Later/);
    expect(button(first, "Move up")).toContain('disabled=""');
    expect(button(first, "Move down")).not.toContain('disabled=""');
    const last = render({}, 1, 2);
    expect(button(last, "Move down")).toContain('disabled=""');
    expect(button(last, "Move up")).not.toContain('disabled=""');
  });

  it("has Edit and Remove", () => {
    const markup = render({}, 0, 1, "Parallel");
    expect(markup).toContain(">Edit<");
    expect(markup).toContain(">Remove<");
  });
});

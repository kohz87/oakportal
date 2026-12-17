import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SignerSource } from "../_lib/signer-source-types";
import { SignerPersonRow } from "./SignerPersonRow";

vi.mock("@/lib/db/client", () => ({ db: {} }));

const base: SignerSource = {
  key: "c1",
  name: "ZZ UX TEST Mei Ling",
  role: "Director",
  email: "",
  address: "",
  contactId: "contact-1",
  officerId: null,
};

function render(person: Partial<SignerSource>, added = false) {
  return renderToStaticMarkup(<SignerPersonRow person={{ ...base, ...person }} showRole added={added} onAdd={() => undefined} />);
}

describe("SignerPersonRow", () => {
  it("shows the posts and email on one line with a short Add button", () => {
    const markup = render({ email: "mei.ling@kopi.example", posts: "Director, Managing director, CEO" });
    expect(markup).toContain("<span>Director, Managing director, CEO · mei.ling@kopi.example</span>");
    expect(markup).toContain('aria-label="Add ZZ UX TEST Mei Ling as signer"');
    expect(markup).toContain("Add</button>");
    expect(markup).toContain('class="li esg-wrap-row"');
  });

  it("has no email box, Save to Contacts or No email wording for someone without an email", () => {
    for (const person of [{ contactId: "contact-1" }, { contactId: null, officerId: "officer-1" }]) {
      const markup = render(person);
      expect(markup).not.toContain('type="email"');
      expect(markup).not.toContain("Save to Contacts");
      expect(markup).not.toContain("No email");
      expect(markup).not.toContain("No contact record");
    }
  });

  it("an added person shows a disabled Added button", () => {
    const markup = render({ email: "mei.ling@kopi.example" }, true);
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>[\s\S]*?Added/);
    expect(markup).not.toContain("as signer");
  });
});

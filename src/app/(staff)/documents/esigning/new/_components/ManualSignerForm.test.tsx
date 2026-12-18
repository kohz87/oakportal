import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ManualSignerForm } from "./ManualSignerForm";

vi.mock("../actions/save-signer-contact-action", () => ({ saveSignerContactAction: async () => ({ ok: true, outcome: { kind: "saved", contactId: "c1" } }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("ManualSignerForm Save to Contacts box", () => {
  it("shows the toggle on and usable while the email is empty, after the email field and before Add signer", () => {
    const html = renderToStaticMarkup(<ManualSignerForm onAdd={() => {}} onPending={() => {}} canSaveContact />);
    const label = html.indexOf("Save to Contacts");
    expect(label).toBeGreaterThan(html.indexOf('name="email"'));
    expect(label).toBeLessThan(html.indexOf("Add signer"));
    const toggle = html.slice(html.lastIndexOf("<label", label), label);
    expect(toggle).toContain('role="switch"');
    expect(toggle).toContain('checked=""');
    expect(toggle).not.toContain("disabled");
  });

  it("has no box without the permission", () => {
    const html = renderToStaticMarkup(<ManualSignerForm onAdd={() => {}} onPending={() => {}} />);
    expect(html).not.toContain("Save to Contacts");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ManualSignerForm } from "./ManualSignerForm";

vi.mock("../actions/save-signer-contact-action", () => ({ saveSignerContactAction: async () => ({ ok: true, outcome: { kind: "saved", contactId: "c1" } }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("ManualSignerForm Save to Contacts box", () => {
  it("shows the box, disabled and unticked, under the email box and before Add signer when the user may save contacts", () => {
    const html = renderToStaticMarkup(<ManualSignerForm onAdd={() => {}} onPending={() => {}} canSaveContact />);
    expect(html).toContain("Save to Contacts");
    const box = html.indexOf("Save to Contacts");
    expect(box).toBeGreaterThan(html.indexOf('name="email"'));
    expect(box).toBeLessThan(html.indexOf("Add signer"));
    const input = html.slice(html.lastIndexOf("<input", box), box);
    expect(input).toContain('disabled=""');
    expect(input).not.toContain('checked=""');
  });

  it("has no box without the permission", () => {
    const html = renderToStaticMarkup(<ManualSignerForm onAdd={() => {}} onPending={() => {}} />);
    expect(html).not.toContain("Save to Contacts");
  });
});

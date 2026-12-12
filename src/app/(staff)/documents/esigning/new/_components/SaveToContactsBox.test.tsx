import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SaveToContactsBox } from "./SaveToContactsBox";

describe("SaveToContactsBox", () => {
  it("shows the words and a ticked, enabled box", () => {
    const html = renderToStaticMarkup(<SaveToContactsBox checked disabled={false} onChange={() => {}} />);
    expect(html).toContain("Save to Contacts");
    expect(html).toContain('checked=""');
    expect(html).not.toContain("disabled");
  });

  it("is disabled and unticked when no email is typed", () => {
    const html = renderToStaticMarkup(<SaveToContactsBox checked={false} disabled onChange={() => {}} />);
    expect(html).toContain('disabled=""');
    expect(html).not.toContain('checked=""');
  });

  it("writes why it is greyed as visible text, only while it is", () => {
    const box = (disabled: boolean) => renderToStaticMarkup(<SaveToContactsBox checked={false} disabled={disabled} reason="Type an email first" onChange={() => {}} />);
    expect(box(true)).toContain('<span class="foot-note">Type an email first</span>');
    expect(box(false)).not.toContain("Type an email first");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContactContactFields } from "./ContactContactFields";

const render = (props: { initialEmail?: string; initialPhone?: string }) => renderToStaticMarkup(<ContactContactFields errors={{}} editing {...props} />);

describe("the Finance and HR boxes", () => {
  it("are off, with a note, while the contact has no email or phone", () => {
    const html = render({});
    expect(html.match(/type="checkbox"[^>]*disabled/g)).toHaveLength(2);
    expect(html).toContain("Add an email or phone first.</p>");
    const note = html.match(/<p[^>]*>(?=Add an email or phone first)/)?.[0] ?? "";
    expect(note).not.toContain("keep-space");
    expect(note).not.toContain("aria-hidden");
  });
  it("are on once there is an email or a phone", () => {
    for (const props of [{ initialEmail: "a@example.com" }, { initialPhone: "91234567" }]) {
      const html = render(props);
      expect(html).not.toMatch(/type="checkbox"[^>]*disabled/);
      expect(html).not.toContain("Add an email or phone first");
    }
  });
  it("have a visible label that names the group", () => {
    const html = render({ initialEmail: "a@example.com" });
    expect(html).toMatch(/<fieldset class="fs contact-purposes"><legend>Main email and phone used for<\/legend><div class="chips">/);
  });
});

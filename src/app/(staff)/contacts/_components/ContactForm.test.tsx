import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ContactForm } from "./ContactForm";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, replace() {}, refresh() {} }), usePathname: () => "/contacts/new" }));

describe("ContactForm", () => {
  it("does not say the fields are below the type choice", () => {
    const html = renderToStaticMarkup(<ContactForm mode="create" action={async () => ({ ok: false, error: "", fieldErrors: {} })} cancelHref="/contacts" />);
    expect(html).toContain("The other fields follow your choice.");
    expect(html).not.toContain("fields below");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions/unlink-contact-action", () => ({ unlinkContactAction: vi.fn() }));
vi.mock("../../../_shared/use-menu-confirm", () => ({ useMenuConfirm: () => ({ ask: vi.fn() }) }));
vi.mock("../../../_shared/ConfirmMenu", () => ({
  ConfirmMenu: ({ text, children }: { text: string; children: unknown }) => <div data-menu={text}>{children as never}</div>,
}));

import { ContactRowActions } from "./ContactRowActions";

const person = (roles: string[]) => ({
  key: "c1",
  contactId: "c1",
  name: "Mei Ling Tan",
  contactType: "INDIVIDUAL",
  email: "",
  phone: "",
  roles: roles.map((relationship, index) => ({ linkId: "l" + index, relationship, isPrimary: false, isPoc: false })),
});

describe("ContactRowActions", () => {
  it("gives a person with one role an Unlink button", () => {
    expect(renderToStaticMarkup(<ContactRowActions companyId="co1" row={person(["DIRECTOR"])} />)).toContain(">Unlink<");
  });
  it("gives a person with several roles an Unlink menu", () => {
    const html = renderToStaticMarkup(<ContactRowActions companyId="co1" row={person(["DIRECTOR", "Shareholder"])} />);
    expect(html).toContain("Unlink…");
  });
  it("shows nothing for a removed contact", () => {
    expect(renderToStaticMarkup(<ContactRowActions companyId="co1" row={{ ...person(["Agent"]), contactId: null }} />)).toBe("");
  });
});

import { isTag } from "domhandler";
import { DomUtils, parseDocument } from "htmlparser2"; // DomUtils has no isTag; take it from domhandler
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CompanyLinksCard } from "./CompanyLinksCard";
import { ContactDetailsCard } from "./ContactDetailsCard";

vi.mock("@/components/ui/useToast", () => ({ useToast: () => ({ toast: () => {} }) }));
vi.mock("./RevealIdNumberButton", () => ({ RevealIdNumberButton: () => null }));
vi.mock("./AddContactDetailForm", () => ({ AddContactDetailForm: () => null }));
vi.mock("./EditContactDetailButton", () => ({ EditContactDetailButton: () => null }));
vi.mock("./RemoveDetailButton", () => ({ RemoveDetailButton: () => null }));
vi.mock("./LinkCompanyForm", () => ({ LinkCompanyForm: () => null }));
vi.mock("./UnlinkCompanyButton", () => ({ UnlinkCompanyButton: () => null }));

const headerOf = (html: string) => {
  const doc = parseDocument(html);
  const head = DomUtils.findOne((el) => el.attribs.class === "card-h", doc.children, true);
  return DomUtils.getChildren(head!).filter(isTag);
};

const details = [{ id: "d1", detailType: "EMAIL", value: "made.up@example.test", label: null, purposes: [] }];
const links = [{ linkId: "l1", companyId: "co1", name: "Harbourline Logistics Pte. Ltd.", relationship: "Director", isPrimary: false, isPoc: false }];

describe("contact page card headers", () => {
  it("keep the Details card's two actions together", () => {
    const children = headerOf(renderToStaticMarkup(<ContactDetailsCard contactId="c1" idNumberMasked={null} identificationType={null} nationality={null} details={details} />));
    expect(children).toHaveLength(2);
    expect(children[0].attribs.class).toBe("stack");
    expect(children[1].attribs.class).toBe("acts");
    const text = DomUtils.textContent(children[1]);
    expect(text).toContain("Add detail");
    expect(text).toContain("Remove…");
  });

  it("keep the Companies card's two actions together", () => {
    const children = headerOf(renderToStaticMarkup(<CompanyLinksCard contactId="c1" links={links} companyOptions={[]} />));
    expect(children).toHaveLength(2);
    expect(children[0].attribs.class).toBe("stack");
    expect(children[1].attribs.class).toBe("acts");
    const text = DomUtils.textContent(children[1]);
    expect(text).toContain("Link company");
    expect(text).toContain("Unlink…");
  });

  it("shows a linked company by its short name with the full name on hover", () => {
    const html = renderToStaticMarkup(<CompanyLinksCard contactId="c1" links={links} companyOptions={[]} />);
    expect(html).toContain(">Harbourline Logistics</a>");
    expect(html).toContain('title="Harbourline Logistics Pte. Ltd."');
    expect(html).not.toContain(">Harbourline Logistics Pte. Ltd.</a>");
  });
});

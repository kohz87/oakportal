import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ResponseContact } from "@/server/contacts/from-response/response-contact";
import { AddContactHead } from "./AddContactHead";
import { ContactForm } from "./ContactForm";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, replace() {}, refresh() {} }), usePathname: () => "/contacts/new" }));
vi.mock("../actions/search-contact-responses-action", () => ({ searchContactResponsesAction: vi.fn() }));

const filled: ResponseContact = {
  responseId: "r1", from: "ZZ Tan Mei", formTitle: "ZZ UX TEST Onboarding", submittedAt: "2026-12-30T04:00:00.000Z", contactType: "INDIVIDUAL", fullName: "ZZ Tan Mei", nationality: "Singapore",
  identificationType: "FIN", idNumberMasked: "F••••567N", uen: "", email: "zz@example.test", phone: "+65 8000 0000", extras: { fullAddress: "1 ZZ Road" }, notTaken: ["Date of birth: 31 Dec"],
};

describe("Add contact from a form submission", () => {
  it("offers it only to somebody who may read forms", () => {
    expect(renderToStaticMarkup(<AddContactHead canFill canLink filled={null} />)).toContain("Fill from a form submission");
    expect(renderToStaticMarkup(<AddContactHead canFill={false} canLink filled={null} />)).not.toContain("form submission");
  });

  it("says where the page was filled in from, what else is saved and what was not taken", () => {
    const html = renderToStaticMarkup(<AddContactHead canFill canLink filled={filled} />);
    expect(html).toContain("<b>ZZ Tan Mei</b>, ZZ UX TEST Onboarding, 30 Dec 2026.");
    expect(html).toContain("The submission is linked to the contact when you create it.");
    expect(html).toContain("Also saved: Address: 1 ZZ Road.");
    expect(html).toContain("Not taken over: Date of birth: 31 Dec.");
    expect(renderToStaticMarkup(<AddContactHead canFill canLink={false} filled={filled} />)).not.toContain("is linked");
  });

  it("fills in the boxes, and shows the ID number only as its mask", () => {
    const html = renderToStaticMarkup(<ContactForm mode="create" action={async () => ({ ok: false, error: "", fieldErrors: {} })} filled={filled} cancelHref="/contacts" />);
    expect(html).toMatch(/name="fullName"[^>]*value="ZZ Tan Mei"/);
    expect(html).toMatch(/name="email"[^>]*value="zz@example.test"|value="zz@example.test"[^>]*name="email"/);
    expect(html).toMatch(/<option value="Singapore" selected/);
    expect(html).toMatch(/<option value="FIN" selected/);
    expect(html).toContain('placeholder="F••••567N, from the submission"');
    expect(html).toContain('name="responseId" value="r1"');
    expect(html).toContain("Create contact");
  });
});

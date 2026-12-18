import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ToastContext } from "@/components/ui/ToastContext";
import { OwnerFact } from "./OwnerFact";

// The server action reaches the database when imported; these tests only draw the fact.
vi.mock("../actions/assign-company-owner-action", () => ({ assignCompanyOwnerAction: vi.fn() }));

const options = [
  { value: "", label: "Unassigned" },
  { value: "u1", label: "ZZ UX TEST Owner" },
];

function render(props: { ownerUserId: string | null; ownerName: string | null; canChange: boolean }) {
  return renderToStaticMarkup(
    <ToastContext.Provider value={{ toast: () => undefined }}>
      <OwnerFact companyId="c1" ownerOptions={options} {...props} />
    </ToastContext.Provider>,
  );
}

describe("OwnerFact", () => {
  it("shows Unassigned when there is no owner", () => {
    expect(render({ ownerUserId: null, ownerName: null, canChange: false })).toContain("<b>Unassigned</b>");
  });

  it("shows the owner's name", () => {
    expect(render({ ownerUserId: "u1", ownerName: "ZZ UX TEST Owner", canChange: false })).toContain("<b>ZZ UX TEST Owner</b>");
  });

  it("has no button and no chevron when the person may not change the owner", () => {
    const html = render({ ownerUserId: "u1", ownerName: "ZZ UX TEST Owner", canChange: false });
    expect(html).not.toContain("<button");
    expect(html).not.toContain("<svg");
  });

  it("has a menu button when the person may change the owner", () => {
    expect(render({ ownerUserId: "u1", ownerName: "ZZ UX TEST Owner", canChange: true })).toMatch(/<button[^>]*aria-expanded="false"/);
  });

  it("does not list the options while the menu is closed", () => {
    const html = render({ ownerUserId: "u1", ownerName: "ZZ UX TEST Owner", canChange: true });
    expect(html).not.toContain("value-menu-item");
  });
});

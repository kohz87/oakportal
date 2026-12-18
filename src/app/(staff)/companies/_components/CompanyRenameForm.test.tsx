import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CompanyRenameForm } from "./CompanyRenameForm";

// The shared form hook is replaced so a test can hand the form a returned result.
const mocks = vi.hoisted(() => ({ state: null as unknown }));
vi.mock("@/app/(staff)/_shared/use-kept-form", () => ({
  useKeptForm: () => ({ state: mocks.state, pending: false, blocked: false, formProps: {} }),
}));
vi.mock("../[id]/actions/rename-company-action", () => ({ renameCompanyAction: vi.fn() }));

afterEach(() => {
  mocks.state = null;
});

function render(): string {
  return renderToStaticMarkup(
    <CompanyRenameForm companyId="c1" currentName="ZZ UX TEST Alpha Pte. Ltd." onRenamed={() => {}} onCancel={() => {}} />,
  );
}

describe("CompanyRenameForm", () => {
  it("shows the current name and the two fields", () => {
    const html = render();
    expect(html).toContain("Current name: ZZ UX TEST Alpha Pte. Ltd.");
    expect(html).toContain("New name");
    expect(html).toContain("Effective date");
  });

  it("says the old name is kept under Former names", () => {
    expect(render()).toContain("The old name is kept under Former names.");
  });

  it("has the Change name primary action and a Cancel", () => {
    const html = render();
    expect(html).toContain("Change name");
    expect(html).toContain(">Cancel<");
  });

  it("shows a returned effective-date error beside the date", () => {
    mocks.state = { ok: false, error: "Enter the effective date.", fieldErrors: { effectiveDate: ["Enter the effective date."] } };
    const html = render();
    expect(html).toContain('data-field-error="effectiveDate"');
    expect(html).toContain("Enter the effective date.");
  });
});

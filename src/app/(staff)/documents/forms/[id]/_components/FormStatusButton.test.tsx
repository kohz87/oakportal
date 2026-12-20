import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FormStatusButton } from "./FormStatusButton";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/documents/forms/f/builder" }));
vi.mock("../actions/set-form-status-action", () => ({ setFormStatusAction: vi.fn() }));
vi.mock("../actions/delete-form-action", () => ({ deleteFormAction: vi.fn() }));

describe("FormStatusButton", () => {
  it("offers Publish for a draft and Publish changes for a published form", () => {
    expect(renderToStaticMarkup(<FormStatusButton formId="f" status="DRAFT" />)).toContain(">Publish<");
    expect(renderToStaticMarkup(<FormStatusButton formId="f" status="PUBLISHED" />)).toContain("Publish changes");
  });
  it("calls the way back from an archived form Unarchive", () => {
    const html = renderToStaticMarkup(<FormStatusButton formId="f" status="ARCHIVED" />);
    expect(html).toContain("Unarchive");
    expect(html).not.toContain("Restore as draft");
  });
  it("shows no empty more menu for an archived form when the person cannot delete", () => {
    expect(renderToStaticMarkup(<FormStatusButton formId="f" status="ARCHIVED" />)).not.toContain("More form actions");
    expect(renderToStaticMarkup(<FormStatusButton formId="f" status="ARCHIVED" canDelete />)).toContain("More form actions");
  });
});

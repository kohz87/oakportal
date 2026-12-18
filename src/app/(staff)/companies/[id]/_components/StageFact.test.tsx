import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ToastContext } from "@/components/ui/ToastContext";
import { StageFact } from "./StageFact";

// The server action reaches the database when imported; these tests only draw the fact.
vi.mock("../actions/set-company-stage-action", () => ({ setCompanyStageAction: vi.fn() }));

function render(stage: string, canChange: boolean) {
  return renderToStaticMarkup(
    <ToastContext.Provider value={{ toast: () => undefined }}>
      <StageFact companyId="c1" stage={stage} canChange={canChange} />
    </ToastContext.Provider>,
  );
}

describe("StageFact", () => {
  it("offers a menu button with the stage label when the person may change it", () => {
    const html = render("ACTIVE", true);
    expect(html).toContain("<b>Active</b>");
    expect(html).toMatch(/<button[^>]*aria-expanded="false"/);
  });

  it("shows only the label, with no button and no chevron, when the person may not change it", () => {
    const html = render("ACTIVE", false);
    expect(html).toContain("<b>Active</b>");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("aria-expanded");
    expect(html).not.toContain("<svg");
  });

  it("never submits a form", () => {
    const html = render("PROSPECT", true);
    expect(html).not.toContain("<form");
    expect(html).not.toContain('type="submit"');
  });

  it("shows Not set for a stage it does not know", () => {
    expect(render("ZZ", false)).toContain("<b>Not set</b>");
  });
});

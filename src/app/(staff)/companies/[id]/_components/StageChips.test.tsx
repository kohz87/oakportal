import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ToastContext } from "@/components/ui/ToastContext";
import { StageChips } from "./StageChips";

// The server action reaches the database when imported; these tests only draw the chips.
vi.mock("../actions/set-company-stage-action", () => ({ setCompanyStageAction: vi.fn() }));
import { STAGE_CHANGE_NOTES, STRONG_STAGE_CHANGES } from "./stage-change-notes";

function render(stage: string) {
  return renderToStaticMarkup(
    <ToastContext.Provider value={{ toast: () => undefined }}>
      <StageChips companyId="c1" stage={stage} />
    </ToastContext.Provider>,
  );
}

describe("StageChips", () => {
  it("states the current stage in words and marks its chip", () => {
    const html = render("ACTIVE");
    expect(html).toContain("Current stage: <b>Active</b>");
    expect(html).toContain('aria-current="step"');
  });

  it("never submits a form: every chip is a plain button that opens the confirmation", () => {
    const html = render("PROSPECT");
    expect(html).not.toContain("<form");
    expect(html).not.toContain('type="submit"');
    expect(html.match(/<button[^>]*class="chip/g)?.length).toBe(5);
  });

  it("does not show the confirmation until a chip is chosen", () => {
    expect(render("ACTIVE")).not.toContain('role="dialog"');
  });
});

describe("stage change notes", () => {
  it("gives every stage a note, with Dormant and Ceased as the strong ones", () => {
    expect(Object.keys(STAGE_CHANGE_NOTES).sort()).toEqual(["ACTIVE", "CEASED", "DORMANT", "ONBOARDING", "PROSPECT"]);
    expect([...STRONG_STAGE_CHANGES]).toEqual(["DORMANT", "CEASED"]);
  });
});

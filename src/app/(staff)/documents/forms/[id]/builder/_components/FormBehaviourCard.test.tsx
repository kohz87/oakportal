import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FormBehaviourCard } from "./FormBehaviourCard";

vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast: vi.fn() }) }));
vi.mock("../../actions/save-form-settings-action", () => ({ saveFormSettingsAction: vi.fn() }));

describe("FormBehaviourCard", () => {
  it("says a default AI connector is needed when several are on and none is the default", () => {
    const html = renderToStaticMarkup(<FormBehaviourCard draftDays={30} formId="ZZ-FORM-1" saveAndContinue canEdit hasAiConnector={false} aiNeedsDefault />);
    expect(html).toContain("Needs a default AI connector.");
    expect(html).toContain("Choose the default");
    expect(html).not.toContain("Set one up");
  });

  it("has the words first and the switch on the right, like the rows under it", () => {
    const html = renderToStaticMarkup(<FormBehaviourCard draftDays={30} formId="ZZ-FORM-1" saveAndContinue canEdit hasAiConnector={false} />);
    expect(html).toMatch(/<div class="li"><span class="a"><b>Clients can save and come back<\/b><span>Answers are kept for 30 days<\/span><\/span><label class="tpill bare">/);
    expect(html).toContain('class="tpill-label sr-only"');
  });

  it("says how many days answers are kept, from the form's own setting", () => {
    const html = renderToStaticMarkup(<FormBehaviourCard formId="ZZ-FORM-1" saveAndContinue draftDays={14} canEdit hasAiConnector={false} />);
    expect(html).toContain("Answers are kept for 14 days");
    expect(renderToStaticMarkup(<FormBehaviourCard formId="ZZ-FORM-1" saveAndContinue draftDays={1} canEdit hasAiConnector={false} />)).toContain("kept for 1 day<");
  });
});

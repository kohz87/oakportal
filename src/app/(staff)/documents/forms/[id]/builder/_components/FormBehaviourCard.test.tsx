import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FormBehaviourCard } from "./FormBehaviourCard";

vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast: vi.fn() }) }));
vi.mock("../actions/set-form-save-later-action", () => ({ setFormSaveLaterAction: vi.fn() }));

describe("FormBehaviourCard", () => {
  it("has the words first and the switch on the right, like the rows under it", () => {
    const html = renderToStaticMarkup(<FormBehaviourCard formId="ZZ-FORM-1" saveAndContinue canEdit hasAiConnector={false} />);
    expect(html).toMatch(/<div class="li"><span class="a"><b>Clients can save and come back<\/b><span>Answers are kept for 30 days<\/span><\/span><label class="tpill bare">/);
    expect(html).toContain('class="tpill-label sr-only"');
  });
});

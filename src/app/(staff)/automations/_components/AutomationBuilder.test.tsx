import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AutomationBuilder, type AutomationBuilderProps } from "./AutomationBuilder";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined, push: () => undefined }) }));
vi.mock("@/components/ui/UnsavedChangesGuard", () => ({ UnsavedChangesGuard: () => null }));
vi.mock("../actions/save-automation-action", () => ({ saveAutomationAction: vi.fn() }));
vi.mock("../actions/enable-automation-action", () => ({ enableAutomationAction: vi.fn() }));
vi.mock("../actions/pause-automation-action", () => ({ pauseAutomationAction: vi.fn() }));
vi.mock("../actions/archive-automation-action", () => ({ archiveAutomationAction: vi.fn() }));
vi.mock("../actions/test-on-event-action", () => ({ testOnRecentEventAction: vi.fn() }));

const PROPS: AutomationBuilderProps = {
  automationId: "a1",
  saved: { name: "ZZ UX TEST", description: null, trigger: "FORM_SUBMITTED", formId: "f1", conditions: {}, steps: [] },
  savedFormTitle: "ZZ UX TEST form",
  status: "DRAFT",
  forms: [],
  questions: [],
  idQuestions: [],
  problems: [],
  responses: [{ id: "r1", label: "Mei Ling Tan", submittedAt: "2026-12-01T02:00:00.000Z" }],
  canSeeResponses: true,
  canEdit: false,
  canApprove: false,
  canArchive: false,
};
const render = (patch: Partial<AutomationBuilderProps>) => renderToStaticMarkup(<AutomationBuilder {...PROPS} {...patch} />);

describe("AutomationBuilder", () => {
  it("offers the test for a live automation, and not for an archived one", () => {
    expect(render({})).toContain("Test on this response");
    expect(render({ status: "ARCHIVED" })).not.toContain("Test on this response");
  });

  it("says why the test cannot run for a viewer without permission to see responses", () => {
    const html = render({ canSeeResponses: false, responses: [] });
    expect(html).toContain("You need permission to see form responses to test on them.");
    expect(html).not.toContain("No responses yet");
  });

  it("names a saved condition on an ID number question", () => {
    const conditions = { groups: [{ logic: "and", rules: [{ fieldKey: "answer.nric", operator: "not_empty" }] }] };
    const html = render({ saved: { ...PROPS.saved, conditions }, idQuestions: [{ key: "nric", label: "ZZ UX TEST NRIC" }] });
    expect(html).toContain("ZZ UX TEST NRIC (an ID number, which cannot be checked)");
    expect(html).not.toContain("A question that is no longer on the form");
  });
});

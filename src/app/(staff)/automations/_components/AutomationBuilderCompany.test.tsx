import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AutomationBuilder, type AutomationBuilderProps } from "./AutomationBuilder";
import type { ConditionsCardProps } from "./ConditionsCard";

// The builder for a new-company automation and for Hand to Score, and the field names it gives a new condition.
const seen = vi.hoisted(() => ({ cards: [] as ConditionsCardProps[] }));
vi.mock("@/components/ui/UnsavedChangesGuard", () => ({ UnsavedChangesGuard: () => null }));
vi.mock("./ConditionsCard", async (importOriginal) => {
  const real = await importOriginal<typeof import("./ConditionsCard")>();
  return {
    ConditionsCard: (props: ConditionsCardProps) => {
      seen.cards.push(props);
      return <real.ConditionsCard {...props} />;
    },
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined, push: () => undefined }) }));
vi.mock("../actions/save-automation-action", () => ({ saveAutomationAction: vi.fn() }));
vi.mock("../actions/enable-automation-action", () => ({ enableAutomationAction: vi.fn() }));
vi.mock("../actions/pause-automation-action", () => ({ pauseAutomationAction: vi.fn() }));
vi.mock("../actions/archive-automation-action", () => ({ archiveAutomationAction: vi.fn() }));
vi.mock("../actions/test-on-event-action", () => ({ testOnRecentEventAction: vi.fn() }));

const conditions = { groups: [{ logic: "and", rules: [{ fieldKey: "company.status", operator: "equals", value: "LIVE" }] }] };
const PROPS: AutomationBuilderProps = {
  automationId: "a1",
  saved: {
    name: "ZZ UX TEST",
    description: null,
    trigger: "COMPANY_CREATED",
    formId: null,
    conditions,
    steps: [
      { actionType: "START_TASK", config: {} },
      { actionType: "HAND_TO_SCORE", config: { what: "company", instruction: "ZZ UX TEST look" } },
    ],
  },
  savedFormTitle: null,
  status: "DRAFT",
  forms: [],
  questions: [],
  idQuestions: [],
  problems: [],
  responses: [],
  canSeeResponses: false,
  canEdit: true,
  canApprove: false,
  canArchive: false,
};

describe("AutomationBuilder for a new company", () => {
  it("offers the company's details as conditions and the Score settings, and nothing about responses", () => {
    const html = renderToStaticMarkup(<AutomationBuilder {...PROPS} />);
    expect(html).toContain("Leave this empty to run for every new company.");
    expect(html).toContain("Company status is Live");
    expect(html).toContain("Value for condition 1 in group 1");
    expect(html).toContain("What to hand to Score");
    expect(html).toContain("The task from step 1 (Start a task)");
    expect(html).toContain("Then hand the company to Score, with your instruction.");
    expect(html).not.toContain("The finalised vault copy");
    expect(html).not.toContain("Coming later");
    expect(html).not.toContain("Test on this response");
    expect(seen.cards.at(-1)?.firstKey).toBe("company.entityType");
  });

  it("names a new response condition by its answer, so it can be saved", () => {
    seen.cards.length = 0;
    const saved = { ...PROPS.saved, trigger: "FORM_SUBMITTED" as const, formId: "f1", conditions: {}, steps: [] };
    renderToStaticMarkup(<AutomationBuilder {...PROPS} saved={saved} questions={[{ key: "name", label: "Your name" }]} />);
    expect(seen.cards.at(-1)?.firstKey).toBe("answer.name");
  });
});

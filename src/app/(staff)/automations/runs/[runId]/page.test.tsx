import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ paused: false, audit: 0 }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("../../actions/retry-step-action", () => ({ retryStepAction: vi.fn() }));
vi.mock("../../actions/dismiss-step-action", () => ({ dismissStepAction: vi.fn() }));
vi.mock("../../actions/choose-template-action", () => ({ chooseTemplateAction: vi.fn() }));
vi.mock("@/server/automations/list-run-template-choices", () => ({ listRunTemplateChoices: async () => [] }));
vi.mock("../../actions/choose-company-action", () => ({ chooseCompanyAction: vi.fn() }));
vi.mock("../../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => [] }));
vi.mock("../../../_shared/search-company-options-action", () => ({ searchCompanyOptionsAction: vi.fn() }));
vi.mock("@/server/automations/get-automation-run", () => ({
  getAutomationRun: async () => ({
    id: "run1",
    automationId: "a1",
    automationName: "ZZ UX TEST",
    automationArchived: false,
    automationPaused: state.paused,
    status: "SUCCEEDED",
    outcome: { label: "Done", tone: "green" },
    createdAt: new Date("2026-12-01T02:00:00Z"),
    finishedAt: null,
    skipReason: null,
    event: { id: "e1", trigger: "FORM_SUBMITTED", subjectId: "r1", formId: "f1", formTitle: "ZZ UX TEST form", actorName: "ZZ UX TEST", occurredAt: new Date("2026-12-01T02:00:00Z") },
    facts: [],
    rules: [{ label: "Your name is Mei Ling Tan", met: true }],
    responseHref: "/documents/forms/f1/responses/r1",
    steps: [{ id: "s1", position: 0, actionType: "AI_REVIEW", actionLabel: "AI review", status: "SUCCEEDED", attempts: 1, lastError: null, resolutionNote: null, finishedAt: null, outputKind: "aiReview", outputRef: null }],
    audit: Array.from({ length: state.audit }, (_, i) => ({ at: new Date("2026-12-01T02:00:00Z"), actorName: "ZZ UX TEST", summary: "Change " + i })),
  }),
}));

const render = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ runId: "run1" }) }));

describe("run detail page", () => {
  it("shows which rules were true, links the response and says where the review was written", async () => {
    const html = await render();
    expect(html).toContain("Your name is Mei Ling Tan");
    expect(html).toContain("True");
    expect(html).toMatch(/href="\/documents\/forms\/f1\/responses\/r1"[^>]*>ZZ UX TEST form: a response/);
    expect(html).toContain("Review written on the response");
  });

  it("says when the history shows no more than its newest 50 entries", async () => {
    state.audit = 50;
    expect(await render()).toContain("Showing the newest 50 entries.");
    state.audit = 3;
    expect(await render()).not.toContain("Showing the newest");
    state.audit = 0;
  });
});

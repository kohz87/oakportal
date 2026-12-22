import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ canUpdate: false, canEditForms: false, flagged: false, metadata: null as unknown }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({
  hasPermission: async (_ctx: unknown, resource: string, action: string) =>
    resource === "connectors" ? action === "read" || (action === "update" && state.canUpdate) : resource === "forms" && action === "update" ? state.canEditForms : false,
}));
vi.mock("@/server/connectors/find-connector-in-use", () => ({ findConnectorInUse: async () => ({ connector: null, needsDefault: false }) }));
vi.mock("@/server/forms/get-submission", () => ({
  getSubmission: async () => ({
    submission: { id: "cabcdef0123456789", answers: {}, metadata: state.metadata, hasUnresolvedAiWarning: state.flagged, respondentName: "Mei Ling Tan", submittedAt: new Date("2026-12-01T02:00:00Z"), respondentEmail: null },
    form: { title: "ZZ Test form" },
    fields: [],
    companyName: null,
    reviewState: { status: "new", at: null, byId: null },
    tags: [],
    proposal: null,
    files: [],
    idNumbersMasked: false,
  }),
}));
vi.mock("@/server/forms/derive-response-status", () => ({ deriveResponseStatus: () => "New" }));
vi.mock("@/server/forms/given-company-name", () => ({ givenCompanyName: () => null }));
vi.mock("@/lib/workspace/load-user-names", () => ({ loadUserNames: async () => new Map() }));
vi.mock("@/server/forms/responses/list-response-history", () => ({ listResponseHistory: async () => [] }));
const runs = vi.hoisted(() => ({ list: [] as unknown[] }));
vi.mock("@/server/automations/list-response-runs", () => ({ listResponseRuns: async () => runs.list }));
vi.mock("@/server/automations/find-ai-review-automation", () => ({ findAiReviewAutomation: async () => null }));
vi.mock("./_components/RerunAiReviewButton", () => ({ RerunAiReviewButton: () => null }));
vi.mock("./_components/ResponseReviewCard", () => ({ ResponseReviewCard: () => null }));
vi.mock("./_components/ResponseDeleteButton", () => ({ ResponseDeleteButton: () => null }));
vi.mock("./_components/ResponseHistoryCard", () => ({ ResponseHistoryCard: () => null }));
vi.mock("./_components/ResponseAnswersCard", () => ({ ResponseAnswersCard: () => null }));
vi.mock("./_components/ResponseAttachmentsCard", () => ({ ResponseAttachmentsCard: () => null }));
vi.mock("./_components/ResolveAiWarningButton", () => ({ ResolveAiWarningButton: () => <button type="button">Resolve warning</button> }));
vi.mock("./_components/RevealResponseIdsButton", () => ({ RevealResponseIdsButton: () => null }));

async function render() {
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "f1", rid: "r1" }) }));
}

beforeEach(() => {
  state.canUpdate = false;
  state.canEditForms = false;
  state.flagged = false;
  state.metadata = null;
  runs.list = [];
});

const REVIEW = { aiReview: { status: "completed", reviewRequired: true, severity: "high", summary: "The date looks wrong.", tags: ["date"], sections: [], warningSignature: "s1" } };

describe("form response page imported AI review", () => {
  it("shows the imported review in plain words, and the Resolve button for a person who can edit forms", async () => {
    state.flagged = true;
    state.metadata = REVIEW;
    state.canEditForms = true;
    const html = await render();
    expect(html).toContain("The date looks wrong.");
    expect(html).toContain("Needs a look");
    expect(html).toContain("Severity: High");
    expect(html).toContain("Resolve warning");
  });

  it("does not offer Resolve to a person who cannot edit forms, or when there is no warning", async () => {
    state.flagged = true;
    state.metadata = REVIEW;
    expect(await render()).not.toContain("Resolve warning");
    state.canEditForms = true;
    state.flagged = false;
    expect(await render()).not.toContain("Resolve warning");
  });

  it("lists the automation runs made for this response, and nothing when there are none", async () => {
    expect(await render()).not.toContain("Runs for this response");
    runs.list = [{ id: "run1", automationName: "ZZ UX TEST review", createdAt: new Date("2026-12-01T03:00:00Z"), outcome: { label: "Done" } }];
    const html = await render();
    expect(html).toContain("Runs for this response");
    expect(html).toContain("/automations/runs/run1");
  });

  it("shows no review card for a response without one", async () => {
    expect(await render()).not.toContain("old system");
  });
});

describe("form response page AI card setup link", () => {
  it("asks an administrator to set up the AI connector when the person can only read connectors", async () => {
    const html = await render();
    expect(html).toContain("Ask an administrator to set one up");
    expect(html).not.toContain("/setup/connectors");
  });

  it("links to connector setup when the person can update connectors", async () => {
    state.canUpdate = true;
    const html = await render();
    expect(html).toContain('href="/setup/connectors"');
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ canUpdate: false }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({
  hasPermission: async (_ctx: unknown, resource: string, action: string) =>
    resource === "connectors" ? action === "read" || (action === "update" && state.canUpdate) : false,
}));
vi.mock("@/server/connectors/find-connector-in-use", () => ({ findConnectorInUse: async () => ({ connector: null, needsDefault: false }) }));
vi.mock("@/server/forms/get-submission", () => ({
  getSubmission: async () => ({
    submission: { answers: {}, hasUnresolvedAiWarning: false, respondentName: "Mei Ling Tan", submittedAt: new Date("2026-12-01T02:00:00Z"), respondentEmail: null },
    form: { title: "ZZ Test form" },
    fields: [],
    companyName: null,
    review: { reviewedAt: null },
    proposal: null,
    files: [],
    idNumbersMasked: false,
  }),
}));
vi.mock("@/server/forms/derive-response-status", () => ({ deriveResponseStatus: () => "New" }));
vi.mock("@/server/forms/given-company-name", () => ({ givenCompanyName: () => null }));
vi.mock("./_components/MarkReviewedButton", () => ({ MarkReviewedButton: () => null }));
vi.mock("./_components/ResponseAnswersCard", () => ({ ResponseAnswersCard: () => null }));
vi.mock("./_components/ResponseAttachmentsCard", () => ({ ResponseAttachmentsCard: () => null }));
vi.mock("./_components/RevealResponseIdsButton", () => ({ RevealResponseIdsButton: () => null }));

async function render() {
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "f1", rid: "r1" }) }));
}

beforeEach(() => {
  state.canUpdate = false;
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

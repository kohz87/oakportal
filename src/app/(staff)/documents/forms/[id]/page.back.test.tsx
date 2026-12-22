import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, resource: string) => resource === "forms" }));
vi.mock("@/server/forms/get-form", () => ({
  getForm: async () => ({ id: "f1", title: "ZZ UX TEST form", publicId: "zz", status: "PUBLISHED", settings: {}, fields: [], submissionsCount: 0, viewsCount: 0, updatedAt: new Date("2026-12-01T02:00:00Z"), tags: [], description: null }),
}));
vi.mock("@/server/forms/list-submissions", () => ({ listSubmissions: async () => ({ rows: [], total: 0, page: 1, answerColumns: [] }) }));
vi.mock("@/server/forms/list-drafts", () => ({ listDrafts: async () => [] }));
vi.mock("@/server/forms/build-form-public-url", () => ({ buildFormPublicUrl: () => "https://example.test/f/zz" }));
vi.mock("@/server/connectors/find-connector-in-use", () => ({ findConnectorInUse: async () => ({ connector: { id: "c" }, needsDefault: false }) }));
vi.mock("@/server/automations/list-automations", () => ({ listAutomations: async () => [] }));
vi.mock("@/server/automations/is-ai-review-on", () => ({ isAiReviewOn: async () => true }));
vi.mock("../_components/CopyLinkButton", () => ({ CopyLinkButton: () => null }));
vi.mock("../_components/FormTabNav", () => ({ FormTabNav: () => null }));
vi.mock("./_components/FormOverviewStats", () => ({ FormOverviewStats: () => null }));
vi.mock("./_components/FormPublicLinkCard", () => ({ FormPublicLinkCard: () => null }));
vi.mock("./_components/FormResponsesTable", () => ({ FormResponsesTable: () => null }));
vi.mock("./_components/FormDraftsTable", () => ({ FormDraftsTable: () => null }));
vi.mock("./_components/FormSettingsSection", () => ({ FormSettingsSection: () => null }));
vi.mock("./_components/settings/RespondentSettingsCard", () => ({ RespondentSettingsCard: () => null }));
vi.mock("./_components/settings/FormSettingsCards", () => ({ FormSettingsCards: () => null }));
vi.mock("./_components/ResponsesToolbar", () => ({ ResponsesToolbar: () => null }));
vi.mock("./_components/TurnOnAiReviewButton", () => ({ TurnOnAiReviewButton: () => null }));

// The Back button goes to the forms list, so a person who came from a filtered list gets back to the list (the link keeps its place
// through the page's own history when there is one).
describe("form page Back button", () => {
  it("has a Back link to the forms list", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "f1" }), searchParams: Promise.resolve({}) }));
    expect(html).toContain('class="btn sm back-link" href="/documents/forms"');
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, resource: string) => resource === "forms" }));
vi.mock("@/server/forms/get-form", () => ({
  getForm: async () => ({ id: "f1", title: "ZZ UX TEST form", publicId: "zz", status: "PUBLISHED", settings: { respondent: { nameFieldKeys: ["name"], renamingFrom: [] } }, fields: [{ key: "name", type: "SHORT_TEXT", label: "ZZ UX TEST full name", inputType: null, options: null, validation: null }], submissionsCount: 0, viewsCount: 0, updatedAt: new Date("2026-12-01T02:00:00Z"), tags: [], description: null }),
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
vi.mock("./_components/settings/FormSettingsCards", () => ({ FormSettingsCards: () => null }));
vi.mock("./_components/settings/RespondentSettingsCard", () => ({ RespondentSettingsCard: (props: { questions: { label: string }[]; chosen: string[]; unfinished: boolean }) => "card:" + props.questions.map((q) => q.label).join() + ":" + props.chosen.join() + ":" + props.unfinished }));
vi.mock("./_lib/build-settings-tab-props", () => ({ buildSettingsTabProps: () => ({}) }));
vi.mock("./_components/ResponsesToolbar", () => ({ ResponsesToolbar: () => null }));
vi.mock("./_components/TurnOnAiReviewButton", () => ({ TurnOnAiReviewButton: () => null }));

// Staff choose the name questions on the Settings tab.
describe("form page Settings tab", () => {
  it("has the Respondent name card with the questions and the stored choice", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "f1" }), searchParams: Promise.resolve({ tab: "settings" }) }));
    expect(html).toContain("card:ZZ UX TEST full name:name:true");
  });

  it("holds every Settings card in one list, so the gaps between them are the same", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "f1" }), searchParams: Promise.resolve({ tab: "settings" }) }));
    expect(html).toContain('<div class="stack form-gap">card:');
  });
});

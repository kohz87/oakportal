import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const table = vi.hoisted(() => vi.fn<(props: { rows: { id: string }[] }) => null>(() => null));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, resource: string) => resource === "forms" }));
vi.mock("@/server/forms/get-form", () => ({
  getForm: async () => ({ id: "f1", title: "ZZ UX TEST form", publicId: "zz", status: "PUBLISHED", settings: {}, fields: [], submissionsCount: 0, viewsCount: 0, updatedAt: new Date("2026-12-01T02:00:00Z"), tags: [], description: null }),
}));
// 120 drafts: d000 is the newest saved and has the highest progress; progress falls by one a draft down the list.
vi.mock("@/server/forms/list-drafts", () => ({
  listDrafts: async () =>
    Array.from({ length: 120 }, (_, i) => ({
      id: "d" + String(i).padStart(3, "0"),
      respondentEmail: "zz" + i + "@example.test",
      respondentName: null,
      companyName: null,
      progress: 100 - i,
      lastSavedAt: new Date(Date.UTC(2026, 11, 1) - i * 60000),
      expiresAt: new Date(Date.UTC(2027, 0, 1)),
    })),
}));
vi.mock("@/server/forms/list-submissions", () => ({ listSubmissions: async () => null }));
vi.mock("@/server/forms/build-form-public-url", () => ({ buildFormPublicUrl: () => "https://example.test/f/zz" }));
vi.mock("@/server/connectors/find-connector-in-use", () => ({ findConnectorInUse: async () => ({ connector: null, needsDefault: false }) }));
vi.mock("@/server/automations/list-automations", () => ({ listAutomations: async () => [] }));
vi.mock("@/server/automations/is-ai-review-on", () => ({ isAiReviewOn: async () => false }));
vi.mock("./_components/FormOverviewStats", () => ({ FormOverviewStats: () => null }));
vi.mock("./_components/FormPublicLinkCard", () => ({ FormPublicLinkCard: () => null }));
vi.mock("./_components/FormResponsesTable", () => ({ FormResponsesTable: () => null }));
vi.mock("./_components/ResponsesToolbar", () => ({ ResponsesToolbar: () => null }));
vi.mock("./_components/TurnOnAiReviewButton", () => ({ TurnOnAiReviewButton: () => null }));
vi.mock("../_components/CopyLinkButton", () => ({ CopyLinkButton: () => null }));
vi.mock("../_components/FormTabNav", () => ({ FormTabNav: () => null }));
vi.mock("./_components/FormDraftsTable", () => ({ FormDraftsTable: (props: { rows: { id: string }[] }) => table(props) }));
vi.mock("./_components/FormSettingsSection", () => ({ FormSettingsSection: () => null }));
vi.mock("./_components/settings/RespondentSettingsCard", () => ({ RespondentSettingsCard: () => null }));
vi.mock("./_components/settings/FormSettingsCards", () => ({ FormSettingsCards: () => null }));

const open = async (search: Record<string, string>) => {
  table.mockClear();
  const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "f1" }), searchParams: Promise.resolve({ tab: "drafts", ...search }) }));
  return { html, ids: table.mock.calls[0][0].rows.map((row) => row.id) };
};

describe("saved drafts tab paging", () => {
  it("shows 50 to a page and counts all of them", async () => {
    const { html, ids } = await open({ page: "2" });
    expect(ids).toHaveLength(50);
    expect(ids[0]).toBe("d050");
    expect(html).toContain("51-100 of 120 saved drafts");
  });
  it("puts a page past the end on the last page", async () => {
    expect((await open({ page: "99" })).ids).toHaveLength(20);
  });
  it("sorts all the drafts before cutting the page, so page 1 of progress ascending holds the lowest ones", async () => {
    const { ids } = await open({ sort: "progress" });
    expect(ids[0]).toBe("d119");
    expect(ids).toHaveLength(50);
  });
  it("keeps the sort in the pager link", async () => {
    const { html } = await open({ sort: "progress", dir: "desc" });
    expect(html).toContain("tab=drafts&amp;sort=progress&amp;dir=desc&amp;page=2");
  });
});

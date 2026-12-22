import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const card = vi.hoisted(() => vi.fn<(props: { id: string }) => null>(() => null));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
// 120 forms: the first 70 published, the rest drafts.
vi.mock("@/server/forms/list-forms", () => ({
  listForms: async () =>
    Array.from({ length: 120 }, (_, i) => ({ id: "f" + String(i).padStart(3, "0"), title: "ZZ UX TEST form " + i, status: i < 70 ? "PUBLISHED" : "DRAFT", tags: [], fieldCount: 3, submissionsCount: 0, updatedAt: new Date(), createdAt: new Date(), description: null, publicId: "p" + i })),
}));
vi.mock("@/server/forms/list-form-completion", () => ({ listFormCompletion: async () => new Map() }));
vi.mock("@/server/forms/list-forms-needing-attention", () => ({ listFormsNeedingAttention: async () => [] }));
vi.mock("@/server/forms/list-option-presets", () => ({ listOptionPresets: async () => [] }));
vi.mock("@/server/forms/list-recent-submissions", () => ({ listRecentSubmissions: async () => [] }));
vi.mock("@/server/forms/count-new-responses-by-form", () => ({ countNewResponsesByForm: async () => new Map() }));
vi.mock("@/server/forms/build-form-public-url", () => ({ buildFormPublicUrl: () => "https://example.test/f/x" }));
vi.mock("./_components/FormListCard", () => ({ FormListCard: (props: { id: string }) => card(props) }));
vi.mock("./_components/FormSortMenu", () => ({ FormSortMenu: () => null }));
vi.mock("./_components/FormStatusTabs", () => ({ FormStatusTabs: () => null }));
vi.mock("./_components/FormsSideColumn", () => ({ FormsSideColumn: () => null }));
vi.mock("./_components/NewFormButton", () => ({ NewFormButton: () => null }));
vi.mock("./_components/PresetListsButton", () => ({ PresetListsButton: () => null }));
vi.mock("@/components/ui/InlineSearch", () => ({ InlineSearch: () => null }));

const open = async (search: Record<string, string>) => {
  card.mockClear();
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve(search) }));
  return { html, ids: card.mock.calls.map((call) => call[0].id) };
};

describe("forms list paging", () => {
  it("shows 50 forms a page and the total", async () => {
    const { html, ids } = await open({ page: "3" });
    expect(ids).toHaveLength(20);
    expect(ids[0]).toBe("f100");
    expect(html).toContain("101-120 of 120 forms");
  });
  it("pages the tab's own forms, and keeps the tab in the pager link", async () => {
    const { html, ids } = await open({ status: "published" });
    expect(ids).toHaveLength(50);
    expect(html).toContain("/documents/forms?status=published&amp;page=2");
  });
  it("moves a page past the end to the last page", async () => {
    expect((await open({ page: "99" })).ids).toHaveLength(20);
  });
});

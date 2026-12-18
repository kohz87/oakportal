import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { listSsicCodes, type SsicListPage } from "@/server/ssic/list-ssic-codes";
import { hasPermission } from "@/lib/permissions/has-permission";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ({})) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn(async () => true) }));
vi.mock("@/server/ssic/list-ssic-codes", () => ({ listSsicCodes: vi.fn() }));
vi.mock("./actions/save-ssic-action", () => ({ saveSsicAction: vi.fn() }));
vi.mock("./actions/import-ssic-csv-action", () => ({ importSsicCsvAction: vi.fn() }));
vi.mock("./actions/archive-ssic-action", () => ({ archiveSsicAction: vi.fn() }));
vi.mock("./actions/restore-ssic-action", () => ({ restoreSsicAction: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/setup/ssic",
  useSearchParams: () => new URLSearchParams(),
}));

function listOf(overrides: Partial<SsicListPage>): SsicListPage {
  return { rows: [], total: 0, activeCount: 0, archivedCount: 0, page: 1, pageSize: 50, ...overrides };
}

afterEach(() => {
  vi.mocked(listSsicCodes).mockReset();
});

describe("SSIC codes page", () => {
  it("shows the heading, the rows and the Active and Archived counts", async () => {
    vi.mocked(listSsicCodes).mockResolvedValue(
      listOf({
        rows: [{ id: "s1", code: "62011", description: "Software development", archived: false }],
        total: 1,
        activeCount: 1,
        archivedCount: 2,
      }),
    );
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("SSIC codes");
    expect(html).toContain("62011");
    expect(html).toContain("Software development");
    expect(html).toContain("Active (1)");
    expect(html).toContain("Archived (2)");
    expect(html).toContain("Import CSV");
    expect(html).toContain("Add code");
  });

  it("hides Add code, Import CSV, Edit and Archive from a person with no catalog permission", async () => {
    vi.mocked(hasPermission).mockResolvedValue(false);
    vi.mocked(listSsicCodes).mockResolvedValue(
      listOf({ rows: [{ id: "s1", code: "62011", description: "Software development", archived: false }], total: 1, activeCount: 1 }),
    );
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    vi.mocked(hasPermission).mockResolvedValue(true);
    expect(html).toContain("62011");
    for (const label of ["Add code", "Import CSV", "Edit"]) expect(html).not.toContain(label);
    // "Archived (0)" is the tab, not the action.
    expect(html).not.toMatch(/\bArchive\b/);
  });

  it("says there are no codes yet when the list is empty", async () => {
    vi.mocked(listSsicCodes).mockResolvedValue(listOf({}));
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("No SSIC codes yet");
  });

  it("shows the no-match empty state for a search with no result", async () => {
    vi.mocked(listSsicCodes).mockResolvedValue(listOf({ activeCount: 3 }));
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ q: "zzzz" }) }));
    expect(html).toContain("No SSIC codes match");
  });
});

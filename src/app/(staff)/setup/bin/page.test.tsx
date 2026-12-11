import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { listDeletedItems, type DeletedList } from "@/server/recycle-bin/list-deleted-items";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ({})) }));
vi.mock("@/server/recycle-bin/list-deleted-items", () => ({ listDeletedItems: vi.fn() }));
vi.mock("./_components/PurgeAllButton", () => ({ PurgeAllButton: () => null }));
vi.mock("./_components/RestoreItemButton", () => ({ RestoreItemButton: () => null }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/setup/bin",
  useSearchParams: () => new URLSearchParams(),
}));

const counts = { company: 0, contact: 0, vault: 0, template: 0, partial: 0, form: 0, generated: 0 };

function listOf(overrides: Partial<DeletedList>): DeletedList {
  return { items: [], counts, visible: [], ...overrides };
}

afterEach(() => {
  vi.mocked(listDeletedItems).mockReset();
});

describe("recycle bin page", () => {
  it("says the bin is empty when nothing was deleted", async () => {
    vi.mocked(listDeletedItems).mockResolvedValue(listOf({}));
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("The recycle bin is empty");
    expect(html).not.toContain("company selector");
  });

  it("shows the detail line and who deleted a generated document", async () => {
    vi.mocked(listDeletedItems).mockResolvedValue(
      listOf({
        visible: ["generated"],
        counts: { ...counts, generated: 1 },
        items: [
          {
            kind: "generated",
            id: "g1",
            label: "Minutes draft",
            detail: "Kopi Lane Holdings · Board resolution v2",
            deletedAt: new Date("2026-12-10T10:00:00+08:00"),
            deletedById: null,
            deletedByName: "Arjun Nair",
            reason: null,
          },
        ],
      }),
    );
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Minutes draft");
    expect(html).toContain("Kopi Lane Holdings · Board resolution v2");
    expect(html).toContain("Arjun Nair");
  });
});

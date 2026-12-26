import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { listDeletedItems, type DeletedList } from "@/server/recycle-bin/list-deleted-items";
import type { BinGroup } from "@/server/recycle-bin/list-bin-groups";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ({})) }));
vi.mock("@/server/recycle-bin/list-deleted-items", () => ({ listDeletedItems: vi.fn() }));
const bin = vi.hoisted(() => ({ groups: [] as BinGroup[] }));
vi.mock("@/server/recycle-bin/list-bin-groups", () => ({ listBinGroups: vi.fn(async () => bin.groups) }));
vi.mock("./_components/RestoreGroupButton", () => ({ RestoreGroupButton: ({ groupId }: { groupId: string }) => <i>{"restore all " + groupId}</i> }));
vi.mock("./_components/PurgeAllButton", () => ({ PurgeAllButton: () => null }));
vi.mock("./_components/RestoreItemButton", () => ({ RestoreItemButton: () => null }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/setup/bin",
  useSearchParams: () => new URLSearchParams(),
}));

const counts = { company: 0, contact: 0, vault: 0, template: 0, partial: 0, form: 0, generated: 0 };

function listOf(overrides: Partial<DeletedList>): DeletedList {
  return { items: [], counts, visible: [], cutKinds: [], ...overrides };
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

  it("shows what went there together as one line with one button, and no card when there is none", async () => {
    vi.mocked(listDeletedItems).mockResolvedValue(listOf({}));
    expect(renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }))).not.toContain("Moved together");
    bin.groups = [{ id: "g1", cleared: true, templates: 52, sections: 57, deletedByName: "ZZ UX TEST Owner", deletedAt: new Date("2026-12-26T00:00:00Z") }];
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    bin.groups = [];
    expect(html).toContain("52 templates and 57 sections");
    expect(html).toContain("Remove all but… · ZZ UX TEST Owner");
    expect(html).toContain("restore all g1");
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

  const item = (n: number) => ({
    kind: "company" as const,
    id: "c" + n,
    label: "ZZ UX TEST Company " + String(n).padStart(3, "0"),
    deletedAt: new Date(Date.UTC(2026, 0, 1) + n * 60_000),
    deletedById: null,
    deletedByName: null,
    reason: null,
  });

  it("gives an exact total when no kind was cut", async () => {
    vi.mocked(listDeletedItems).mockResolvedValue(listOf({ visible: ["company"], counts: { ...counts, company: 60 }, items: Array.from({ length: 60 }, (_, n) => item(n)) }));
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("1-50 of 60 records");
  });

  it("pages a long bin, the whole list in order before the cut, and says when the oldest are left out", async () => {
    vi.mocked(listDeletedItems).mockResolvedValue(
      listOf({ visible: ["company"], counts: { ...counts, company: 1500 }, cutKinds: ["company"], items: Array.from({ length: 120 }, (_, n) => item(n)) }),
    );
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ page: "3", sort: "deleted", dir: "desc" }) }));
    // Newest first across all pages: page 3 holds the 20 oldest of the 120 (numbers 19 down to 0).
    // The bin holds more than the list read, so the pager's total says so.
    expect(html).toContain("101-120 of 120+ records");
    expect(html).toContain("ZZ UX TEST Company 000");
    expect(html).toContain("ZZ UX TEST Company 019");
    expect(html).not.toContain("ZZ UX TEST Company 020");
    expect(html).toContain("sort=deleted&amp;dir=desc&amp;page=2");
    expect(html).toContain("newest 1,000 deleted records of each kind");
    expect(html).toContain("1500");
  });
});

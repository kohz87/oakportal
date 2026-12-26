import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SectionRow } from "../_lib/section-rows";
import { SectionsTable } from "./SectionsTable";

const memory = vi.hoisted(() => ({ search: "", kind: "" }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/setup/sections", useSearchParams: () => new URLSearchParams() }));
vi.mock("../actions/create-section-action", () => ({ createSectionAction: vi.fn() }));
vi.mock("../../bin/_components/MoveToBinDialog", () => ({ MoveToBinDialog: () => null }));
// The tab remembers what was typed and chosen: the test puts it there.
vi.mock("@/components/ui/use-tab-key", () => ({ useTabKey: (name: string) => name }));
vi.mock("@/components/ui/use-tab-memory", () => ({ useTabMemory: (key: string, start: unknown) => [key === "sections-search" ? memory.search : key === "sections-kind" ? memory.kind : start, vi.fn()] }));

describe("SectionsTable", () => {
  const row = (n: number, changes: Partial<SectionRow> = {}): SectionRow => ({ id: "s" + n, label: "ZZ UX TEST Section " + String(n).padStart(3, "0"), kind: "ordinary", use: "on", users: null, isWord: false, ...changes });
  const draw = (rows: SectionRow[], { search = "", kind = "", canCreate = true, canDelete = false } = {}) => {
    Object.assign(memory, { search, kind });
    return renderToStaticMarkup(<SectionsTable rows={rows} canCreate={canCreate} canDelete={canDelete} />);
  };

  it("shows 50 sections a page and a pager", () => {
    const html = draw(Array.from({ length: 120 }, (_, n) => row(n)));
    expect(html).toContain("1-50 of 120 sections");
    expect(html).toContain("ZZ UX TEST Section 049");
    expect(html).not.toContain("ZZ UX TEST Section 050");
  });

  it("says the kind, how it starts and where each one is used", () => {
    const users = { count: 4, templates: [{ id: "t1", name: "ZZ UX TEST template" }], serviceCount: 1, services: ["ZZ UX TEST service"] };
    const html = draw([row(1, { kind: "resolution", use: "required", users }), row(2, { kind: "scope", use: "off" })]);
    for (const words of ["Numbered resolution", "Always on", "4 templates and 1 service", "Scope of work", "Not used"]) expect(html).toContain(words);
    expect(html).toContain('href="/setup/sections/s1"');
    expect(html).not.toMatch(/partial|clause/i);
  });

  it("has tick boxes and a menu on each row only for people who may delete", () => {
    const html = draw([row(1), row(2)], { canDelete: true });
    expect(html).toContain('aria-label="Select ZZ UX TEST Section 001"');
    expect(html).toContain('aria-label="More actions for ZZ UX TEST Section 002"');
    expect(html).toContain("Select all 2 on this page");
    expect(draw([row(1), row(2)])).not.toMatch(/checkbox|More actions/);
    expect(draw([], { canDelete: true })).not.toContain("checkbox");
  });

  it("marks the one that is still a Word file", () => {
    expect(draw([row(1), row(2, { isWord: true })]).split("Word file</span>")).toHaveLength(2);
    expect(draw([row(1)])).not.toContain("Word file");
  });

  it("narrows by name and by kind together, and says so when nothing is left", () => {
    const rows = [row(1, { label: "ZZ UX TEST Signing" }), row(2, { label: "ZZ UX TEST Signing of a resolution", kind: "resolution" }), row(3, { label: "ZZ UX TEST Notice", kind: "resolution" })];
    const html = draw(rows, { search: " signing ", kind: "resolution" });
    expect(html).toContain("ZZ UX TEST Signing of a resolution");
    expect(html).not.toContain("ZZ UX TEST Notice");
    expect(html).not.toContain('href="/setup/sections/s1"');
    expect(draw(rows, { search: "zzz" })).toContain("No sections found");
  });

  it("an empty library offers Add section only to a person who may add", () => {
    expect(draw([])).toContain("No sections yet");
    expect(draw([])).toContain("Add section");
    expect(draw([], { canCreate: false })).not.toContain("Add section");
    expect(draw([])).not.toContain("Search sections");
  });
});

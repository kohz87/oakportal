import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const grants = vi.hoisted(() => ({ create: false, owner: false }));
const lists = vi.hoisted(() => ({ rows: [] as object[], older: [] as string[] }));
vi.mock("@/server/templates/convert-word/find-older-conversions", () => ({ findOlderConversions: vi.fn(async () => new Map(lists.older.map((id) => [id, "untouched"]))) }));
vi.mock("./_components/TemplateMoreMenu", () => ({ TemplateMoreMenu: () => null }));
vi.mock("./_components/TemplateSwitchDialog", () => ({ TemplateSwitchDialog: () => null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ({})) }));
vi.mock("@/server/templates/list-templates", () => ({ listTemplates: vi.fn(async () => lists.rows) }));
vi.mock("@/server/templates/template-document-counts", () => ({ templateDocumentCounts: vi.fn(async () => new Map()) }));
vi.mock("@/server/templates/count-templates", () => ({ countTemplates: vi.fn(async () => 5) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn(async (_ctx: unknown, _resource: string, action: string) => action === "create" && grants.create) }));
vi.mock("./actions/duplicate-template-action", () => ({ duplicateTemplateAction: vi.fn() }));
vi.mock("./_components/NewTemplateButton", () => ({ NewTemplateButton: () => null }));
vi.mock("../bin/_components/MoveToBinDialog", () => ({ MoveToBinDialog: () => null }));
vi.mock("../bin/_components/MoveToBinBar", () => ({ MoveToBinBar: () => null }));
vi.mock("@/server/templates/clear/may-clear", () => ({ mayClear: vi.fn(async () => grants.owner) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/setup/templates",
  useSearchParams: () => new URLSearchParams(),
}));

describe("templates page", () => {
  it("subtitle counts every template, not the search results", async () => {
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ q: "zzz" }) }));
    expect(html).toContain("5 templates used by document generation");
    expect(html).not.toContain("0 templates");
    expect(html).toContain("No templates match “zzz”");
    expect(html).toContain("Clear search");
  });

  it("has Remove all but… in the head only for owners", async () => {
    const draw = async () => renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(await draw()).not.toContain("More actions for templates");
    grants.owner = true;
    expect(await draw()).toContain("More actions for templates");
    grants.owner = false;
  });

  it("says no templates exist yet when nothing is searched or filtered", async () => {
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("No templates yet");
    expect(html).not.toContain("Clear search");
  });

  it("has a filter for older conversions with their number, only while there are any, that keeps the search", async () => {
    const draw = async (params: Record<string, string>) => renderToStaticMarkup(await Page({ searchParams: Promise.resolve(params) }));
    lists.rows = ["t1", "t2"].map((id) => ({ id, name: "ZZ " + id, category: "LETTER", isActive: true, version: 1, updatedAt: new Date("2026-12-01T00:00:00Z"), placeholders: [] }));
    expect(await draw({})).not.toContain("Older conversion");
    lists.older = ["t2"];
    const all = await draw({ q: "ZZ", cat: "LETTER" });
    expect(all).toMatch(/<a class="chip" href="\/setup\/templates\?q=ZZ&amp;cat=LETTER&amp;older=1">Older conversion 1</);
    expect(all).toContain("ZZ t1");
    const filtered = await draw({ q: "ZZ", older: "1" });
    expect(filtered).toMatch(/<a class="chip on" aria-current="true" href="\/setup\/templates\?q=ZZ">Older conversion 1</);
    expect(filtered).toContain('type="hidden" name="older" value="1"');
    expect([filtered.includes("ZZ t1"), filtered.includes("ZZ t2")]).toEqual([false, true]);
    // The last one was replaced: the way out of the filter stays.
    lists.older = [];
    const none = await draw({ older: "1" });
    expect(none).toContain("No templates match Older conversion");
    expect(none).toContain('class="chip on"');
    lists.rows = [];
  });

  it("offers New from sections only to someone who may create templates", async () => {
    const draw = async () => renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(await draw()).not.toContain("New from sections");
    grants.create = true;
    expect(await draw()).toContain('href="/setup/templates/new-from-sections"');
    grants.create = false;
  });
});

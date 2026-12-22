import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const grants = vi.hoisted(() => ({ create: false }));
vi.mock("./_components/TemplateSwitchDialog", () => ({ TemplateSwitchDialog: () => null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: vi.fn(async () => ({})) }));
vi.mock("@/server/templates/list-templates", () => ({ listTemplates: vi.fn(async () => []) }));
vi.mock("@/server/templates/template-document-counts", () => ({ templateDocumentCounts: vi.fn(async () => new Map()) }));
vi.mock("@/server/templates/count-templates", () => ({ countTemplates: vi.fn(async () => 5) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn(async (_ctx: unknown, _resource: string, action: string) => action === "create" && grants.create) }));
vi.mock("./actions/duplicate-template-action", () => ({ duplicateTemplateAction: vi.fn() }));
vi.mock("./_components/NewTemplateButton", () => ({ NewTemplateButton: () => null }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/setup/templates",
  useSearchParams: () => new URLSearchParams(),
}));

describe("templates page", () => {
  it("subtitle counts every template, not the search results", async () => {
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ q: "zzz" }) }));
    expect(html).toContain("5 Word templates used by document generation");
    expect(html).not.toContain("0 Word templates");
    expect(html).toContain("No templates match “zzz”");
    expect(html).toContain("Clear search");
  });

  it("says no templates exist yet when nothing is searched or filtered", async () => {
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("No templates yet");
    expect(html).not.toContain("Clear search");
  });

  it("offers New from sections only to someone who may create templates", async () => {
    const draw = async () => renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(await draw()).not.toContain("New from sections");
    grants.create = true;
    expect(await draw()).toContain('href="/setup/templates/new-from-sections"');
    grants.create = false;
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/server/templates/get-template", () => ({
  getTemplate: async () => ({
    id: "t1",
    name: "Kopi Lane letter",
    description: null,
    category: "LETTER",
    pageSize: "A4",
    contentJson: { type: "doc", content: [] },
  }),
}));
vi.mock("@/server/templates/list-partials", () => ({ listPartials: async () => [] }));
vi.mock("@/server/templates/find-word-template-states", () => ({ findWordTemplateStates: async () => new Map() }));
vi.mock("@/server/templates/load-template-field-specs", () => ({ loadTemplateFieldSpecs: async () => [] }));
vi.mock("./_components/FieldTypesCard", () => ({ FieldTypesCard: () => null }));
vi.mock("@/server/templates/check-word-template-needs", () => ({ checkWordTemplateNeeds: async () => [] }));
vi.mock("./_components/WordTemplateCard", () => ({ WordTemplateCard: () => null }));
const grants = vi.hoisted(() => ({ create: true }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, _resource: string, action: string) => action !== "create" || grants.create }));
vi.mock("../_components/TemplateMoreMenu", () => ({ TemplateMoreMenu: (props: { templateId: string }) => <i>{"menu:" + props.templateId}</i> }));
vi.mock("@/components/editor/RichEditor", async () => {
  const { createElement } = await import("react");
  return { RichEditor: () => createElement("div") };
});
vi.mock("./actions/save-template-action", () => ({ saveTemplateAction: async () => ({ ok: true }) }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("notFound");
  },
  useRouter: () => ({ push: () => undefined, replace: () => undefined, refresh: () => undefined }),
  usePathname: () => "/setup/templates/t1",
  useSearchParams: () => new URLSearchParams(),
}));

describe("template edit page", () => {
  // Every <button> element in the markup: its opening tag and its text.
  function buttons(html: string) {
    return [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => ({
      index: m.index,
      tag: m[1],
      text: m[2].replace(/<[^>]+>/g, "").trim(),
    }));
  }

  it("puts a Save button in the page head that submits the form, above the form", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    const save = buttons(html).find((b) => /type="submit"/.test(b.tag) && /form="template-form"/.test(b.tag) && b.text === "Save");
    expect(save).toBeDefined();
    expect(save!.index!).toBeLessThan(html.indexOf("<form"));
  });

  it("gives the form the id the head button submits", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(html).toContain('id="template-form"');
  });

  it("has exactly one submit button labelled Save", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    const submits = buttons(html).filter((b) => /type="submit"/.test(b.tag) && b.text === "Save");
    expect(submits).toHaveLength(1);
  });

  it("has the menu with Duplicate only for someone who may create templates", async () => {
    const draw = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(await draw()).toContain("menu:t1");
    grants.create = false;
    expect(await draw()).not.toContain("menu:");
    grants.create = true;
  });

  it("takes no room for the save status before a save, and keeps it ready to announce", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(html).not.toContain("tpl-save-row");
    expect(html).toMatch(/class="sr-only"><span class="tpl-status" role="status">/);
  });
});

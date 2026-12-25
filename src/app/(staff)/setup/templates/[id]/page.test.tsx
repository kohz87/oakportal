import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person", userId: "zz-user" }) }));
const stored = vi.hoisted((): { version: number; contentJson: unknown; keys: string[] } => ({ version: 1, contentJson: { type: "doc", content: [] }, keys: [] }));
vi.mock("@/server/templates/get-template", () => ({
  getTemplate: async () => ({
    id: "t1",
    name: "Kopi Lane letter",
    description: null,
    category: "LETTER",
    pageSize: "A4",
    isActive: true,
    ...stored,
  }),
}));
const conversion = vi.hoisted(() => ({ made: false, converter: 9 }));
vi.mock("@/server/templates/convert-word/get-conversion", () => ({ getConversion: async () => (conversion.made ? { converter: conversion.converter, sourceTemplateId: "zz-word" } : null) }));
vi.mock("@/server/templates/list-partials", () => ({ listPartials: async () => [] }));
vi.mock("@/server/templates/decide-preview-sections", () => ({ decidePreviewSections: async () => [] }));
vi.mock("@/server/templates/find-word-template-states", () => ({ findWordTemplateStates: async () => new Map() }));
vi.mock("@/server/templates/load-template-field-specs", () => ({ loadTemplateFieldSpecs: async () => stored.keys.map((key) => ({ key })) }));
vi.mock("@/server/templates/prints-directors-fees", () => ({ printsDirectorsFees: async () => false }));
vi.mock("@/server/templates/workspace-margins", () => ({ workspaceMargins: async () => ({ top: 25, right: 20, bottom: 25, left: 20 }) }));
vi.mock("./_components/FieldTypesCard", () => ({ FieldTypesCard: (props: { specs: { key: string }[] }) => <i>{"types:" + props.specs.map((one) => one.key).join(",")}</i> }));
vi.mock("./_components/TemplateResolutionsCard", () => ({ TemplateResolutionsCard: () => null }));
vi.mock("@/server/templates/check-word-template-needs", () => ({ checkWordTemplateNeeds: async () => [] }));
vi.mock("./_components/WordTemplateCard", () => ({ WordTemplateCard: () => null }));
const change = vi.hoisted(() => ({ kind: "off" }));
vi.mock("@/server/templates/switch/find-template-switch", () => ({ findTemplateSwitch: async () => change }));
vi.mock("../_components/TemplateSwitchButton", () => ({ TemplateSwitchButton: (props: { kind: string }) => <i>{"button:" + props.kind}</i> }));
const grants = vi.hoisted(() => ({ create: true, update: true }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, _resource: string, action: string) => action === "create" ? grants.create : action !== "update" || grants.update }));
vi.mock("../_components/TemplateMoreMenu", () => ({ TemplateMoreMenu: (props: { templateId: string; canDuplicate: boolean; switchKind?: string }) => <i>{["menu", props.templateId, props.canDuplicate, props.switchKind].join(":")}</i> }));
vi.mock("@/components/editor/RichEditor", async () => {
  const { createElement } = await import("react");
  return { RichEditor: () => createElement("div") };
});
vi.mock("./actions/get-clause-wording-action", () => ({ getClauseWordingAction: vi.fn() }));
vi.mock("./actions/save-template-action", () => ({ saveTemplateAction: async () => ({ ok: true }) }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("notFound");
  },
  useRouter: () => ({ push: () => undefined, replace: () => undefined, refresh: () => undefined }),
  usePathname: () => "/setup/templates/t1",
  useSearchParams: () => new URLSearchParams(),
}));

const fold = vi.hoisted(() => ({ key: "" }));
vi.mock("./_lib/use-remembered-fold", () => ({ useRememberedFold: (key: string, starts: string) => [((fold.key = key), starts === "open"), () => undefined] }));

describe("template edit page", () => {
  // Every <button> element in the markup: its opening tag and its text.
  function buttons(html: string) {
    return [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => ({
      index: m.index,
      tag: m[1],
      text: m[2].replace(/<[^>]+>/g, "").trim(),
    }));
  }

  it("puts Save template in the bar after the text, where it submits the form", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    const save = buttons(html).filter((b) => /type="submit"/.test(b.tag) && /form="template-form"/.test(b.tag));
    expect(save.map((b) => b.text)).toEqual(["Save template"]);
    expect(save[0]!.index!).toBeGreaterThan(html.indexOf("</form>"));
    // Why a save was refused shows in the same bar, not at the top of a long page.
    expect(html).toMatch(/tpl-save-row stuck"><div class="form-error full" role="alert">/);
  });

  it("links to the conversion report only for a template made from a Word template", async () => {
    const show = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(await show()).not.toContain("Conversion report");
    conversion.made = true;
    expect(await show()).toContain('href="/setup/templates/t1/convert"');
    expect(await show()).not.toContain("Make a new version from the Word template");
    // One made before the converter carried the look of a date prints it whole: it is said here, where it is opened.
    conversion.converter = 2;
    expect(await show()).toMatch(/Dates print whole.*href="\/setup\/templates\/zz-word\/convert"/);
    Object.assign(conversion, { made: false, converter: 9 });
  });

  it("has no type to set for the place of the resolutions, which have a card of their own", async () => {
    const show = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    stored.keys = ["resolution.items", "custom.bank"];
    expect(await show()).toContain("types:resolution.items,custom.bank<");
    stored.contentJson = { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("slot", "ZZ slot", "required"), repeat: "resolutions" }, content: [{ type: "paragraph" }] }] };
    expect(await show()).toContain("types:custom.bank<");
    Object.assign(stored, { contentJson: { type: "doc", content: [] }, keys: [] });
  });

  it("opens with Details open only for a template just made and still empty", async () => {
    const isOpen = async () => /class="tpl-fold-btn" aria-expanded="(true|false)"/.exec(renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) })))![1];
    expect(await isOpen()).toBe("true");
    Object.assign(stored, { version: 2 });
    expect(await isOpen()).toBe("false");
    Object.assign(stored, { version: 1, contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ" }] }] } });
    expect(await isOpen()).toBe("false");
    Object.assign(stored, { contentJson: { type: "doc", content: [] } });
  });

  it("remembers the fold of Details for the person who is signed in", async () => {
    renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(fold.key).toBe("oakportal.template-details.zz-user");
  });

  it("gives the form the id the button submits", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(html).toContain('id="template-form"');
  });

  it("has the menu with Duplicate for people who may create, and turning on or off for people who may change", async () => {
    const draw = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(await draw()).toContain("menu:t1:true:off");
    grants.create = false;
    expect(await draw()).toContain("menu:t1:false:off");
    grants.update = false;
    expect(await draw()).not.toContain("menu:");
    Object.assign(grants, { create: true, update: true });
  });

  it("has Use this one as a button, not in the menu, on a version waiting to take its Word template's place", async () => {
    change.kind = "use";
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(html).toContain("button:use");
    expect(html).toContain("menu:t1:true:<");
    change.kind = "off";
  });

  it("says beside Save that nothing is unsaved, in a line that is announced when it changes", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(html).toMatch(/class="tpl-status" role="status">All saved\. Documents already made never change\.</);
  });
});

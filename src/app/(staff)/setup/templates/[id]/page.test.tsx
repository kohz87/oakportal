import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { OlderConversion } from "@/server/templates/convert-word/read-older-conversion";
import type { TemplateEditorProps } from "./_components/TemplateEditor";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person", userId: "zz-user" }) }));
const stored = vi.hoisted((): { version: number; contentJson: unknown; content?: string; keys: string[] } => ({ version: 1, contentJson: { type: "doc", content: [] }, keys: [] }));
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
const older = vi.hoisted((): { is: OlderConversion | null } => ({ is: null }));
vi.mock("@/server/templates/convert-word/read-older-conversion", () => ({ readOlderConversion: async () => older.is }));
vi.mock("./_components/CloseOlderConversion", () => ({ CloseOlderConversion: () => <i>It is corrected</i> }));
vi.mock("@/server/templates/convert-word/get-conversion", () => ({ getConversion: async () => (conversion.made ? { converter: conversion.converter, sourceTemplateId: "zz-word" } : null) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({}) }));
vi.mock("@/server/templates/convert-word/repair-converted", () => ({ repairConverted: async (_db: unknown, _id: string, text: unknown) => text }));
vi.mock("@/server/templates/library/list-library-sections", () => ({ listLibrarySections: async () => [{ name: "zz_bank" }] }));
vi.mock("@/server/templates/load-partial-map", () => ({ loadPartialMap: async (_ctx: unknown, names: string[]) => new Map(names.map((name) => [name, { type: "doc" }])) }));
vi.mock("./_components/PreviewWithSections", () => ({ PreviewWithSections: (props: { href: string }) => <i>{"preview:" + props.href}</i> }));
vi.mock("@/server/templates/find-word-template-states", () => ({ findWordTemplateStates: async () => new Map() }));
vi.mock("@/server/templates/load-template-field-specs", () => ({ loadTemplateFieldSpecs: async () => stored.keys.map((key) => ({ key })) }));
vi.mock("@/server/templates/prints-directors-fees", () => ({ printsDirectorsFees: async () => false }));
vi.mock("@/server/generation/load-running-letterhead", () => ({ loadRunningLetterhead: async () => null }));
vi.mock("@/server/templates/workspace-margins", () => ({ workspaceMargins: async () => ({ top: 25, right: 20, bottom: 25, left: 20 }) }));
vi.mock("./_components/FieldTypesCard", () => ({ FieldTypesCard: (props: { specs: { key: string }[] }) => <i>{"types:" + props.specs.map((one) => one.key).join(",")}</i> }));
vi.mock("@/server/templates/check-word-template-needs", () => ({ checkWordTemplateNeeds: async () => [] }));
vi.mock("./_components/WordTemplateCard", () => ({ WordTemplateCard: () => null }));
const change = vi.hoisted(() => ({ kind: "off" }));
vi.mock("@/server/templates/switch/find-template-switch", () => ({ findTemplateSwitch: async () => change }));
vi.mock("../_components/TemplateSwitchButton", () => ({ TemplateSwitchButton: (props: { kind: string }) => <i>{"button:" + props.kind}</i> }));
const grants = vi.hoisted(() => ({ create: true, update: true, delete: false }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, _resource: string, action: string) => action === "create" ? grants.create : action === "delete" ? grants.delete : action !== "update" || grants.update }));
vi.mock("../_components/TemplateMoreMenu", () => ({ TemplateMoreMenu: (props: { templateId: string; canDuplicate: boolean; switchKind?: string; canDelete?: boolean; afterBin?: string }) => <i>{["menu", props.templateId, props.canDuplicate, props.switchKind, ...(props.canDelete ? ["bin", props.afterBin] : [])].join(":")}</i> }));
// The page puts its parts together; what they do is tested in the browser (tests/template-editor-browser.test.ts).
const shown = vi.hoisted((): { props: TemplateEditorProps | null } => ({ props: null }));
vi.mock("./_components/TemplateEditor", () => ({
  TemplateEditor: (props: TemplateEditorProps) => {
    shown.props = props;
    return <>{props.actions}{props.note}{props.fieldTypes}</>;
  },
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("notFound");
  },
  useRouter: () => ({ push: () => undefined, replace: () => undefined, refresh: () => undefined }),
  usePathname: () => "/setup/templates/t1",
  useSearchParams: () => new URLSearchParams(),
}));

describe("template edit page", () => {
  const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });

  it("links to the conversion report only for a template made from a Word template", async () => {
    const show = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(await show()).not.toContain("Conversion report");
    conversion.made = true;
    expect(await show()).toContain('href="/setup/templates/t1/convert"');
    expect(await show()).not.toContain("Made from Word before");
    conversion.made = false;
  });

  // One made before the converter carried the look of a date prints it whole: it is said here, where it is opened, with what is true now.
  it.each<[OlderConversion["way"], string, string | null]>([
    [{ kind: "word", id: "zz-word" }, "Make a new version from the Word template", "/setup/templates/zz-word/convert"],
    [{ kind: "newer", id: "zz-new", name: "ZZ newer", isActive: false }, "Use this one there", "/setup/templates/zz-new"],
    [{ kind: "newer", id: "zz-new", name: "ZZ newer", isActive: true }, "It is the one in use", "/setup/templates/zz-new"],
    [{ kind: "bin", mayRestore: true }, "Restore it from the recycle bin", "/setup/bin"],
    [{ kind: "bin", mayRestore: false }, "Ask somebody who may restore templates", null],
    [{ kind: "gone" }, "correct them here by hand", null],
  ])("says of an older conversion what can be done: %j", async (way, words, href) => {
    conversion.made = true;
    older.is = { way, edited: false };
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    const note = /<div class="li boxed" role="status">.*?<\/div>/.exec(html)![0];
    expect(note).toContain("did not come along");
    expect(note).toContain(words);
    expect([...note.matchAll(/href="([^"]*)"/g)].map((one) => one[1])).toEqual(href ? [href] : []);
    Object.assign(conversion, { made: false });
    older.is = null;
  });

  it("lets somebody who may change templates close that note once the text was saved", async () => {
    const show = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    conversion.made = true;
    older.is = { way: { kind: "gone" }, edited: false };
    expect(await show()).not.toContain("It is corrected");
    older.is.edited = true;
    expect(await show()).toContain("It is corrected");
    grants.update = false;
    expect(await show()).not.toContain("It is corrected");
    Object.assign(grants, { create: true, update: true });
    conversion.made = false;
    older.is = null;
  });

  it("has no type to set for the place of resolutions typed when a document is made, which is no question", async () => {
    const show = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    stored.keys = ["resolution.items", "custom.bank"];
    expect(await show()).toContain("types:resolution.items,custom.bank<");
    stored.contentJson = { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("slot", "ZZ slot", "required"), repeat: "resolutions" }, content: [{ type: "paragraph" }] }] };
    expect(await show()).toContain("types:custom.bank<");
    Object.assign(stored, { contentJson: { type: "doc", content: [] }, keys: [] });
  });

  it("gives everything the template prints as sections, says when they are not stored so yet, and has the wording they take from the library", async () => {
    const show = async (contentJson: object) => {
      stored.contentJson = contentJson;
      renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
      const { doc, turned, words, library } = shown.props!;
      return { titles: (doc.content ?? []).map((node) => node.attrs?.title), turned, words: Object.keys(words), library: library.length };
    };
    const section = { type: "oakSection", attrs: newSectionAttrs("a", "ZZ first", "on"), content: [line("{{> zz_bank}}")] };
    expect(await show({ type: "doc", content: [section] })).toEqual({ titles: ["ZZ first"], turned: false, words: ["zz_bank"], library: 1 });
    expect(await show({ type: "doc", content: [section, line("ZZ loose words")] })).toMatchObject({ titles: ["ZZ first", "ZZ loose words"], turned: true });
    grants.update = false;
    expect(await show({ type: "doc", content: [line("ZZ loose words")] })).toMatchObject({ turned: false });
    grants.update = true;
    // A new one starts with an empty list.
    expect(await show({ type: "doc", content: [{ type: "paragraph" }] })).toMatchObject({ titles: [undefined], turned: false });
    stored.contentJson = { type: "doc", content: [] };
  });

  it("shows a text the editor can't keep as it is, cleaned, with why, and no list of sections to save over it", async () => {
    Object.assign(stored, { contentJson: null, content: '<p onclick="zz()">ZZ words</p><img src="data:image/png;base64,iVBORw0KGgo=">' });
    shown.props = null;
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(html).toContain("This text can only be read here");
    expect(html).toContain("ZZ words");
    expect(html).not.toContain("onclick");
    expect(shown.props).toBeNull();
    // One it can keep opens as a section.
    stored.content = "<p>ZZ words</p>";
    renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(shown.props!.doc.content!.map((node) => node.attrs?.title)).toEqual(["Main text"]);
    expect(shown.props!.notes).toHaveLength(1);
    Object.assign(stored, { contentJson: { type: "doc", content: [] }, content: undefined });
  });

  it("lets people change, duplicate and turn off a template only when they may", async () => {
    const draw = async () => (renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) })), [shown.props!.can, shown.props!.switchKind]);
    expect(await draw()).toEqual([{ update: true, duplicate: true, delete: false, share: true }, "off"]);
    grants.create = false;
    expect(await draw()).toEqual([{ update: true, duplicate: false, delete: false, share: false }, "off"]);
    grants.update = false;
    grants.delete = true;
    expect(await draw()).toEqual([{ update: false, duplicate: false, delete: true, share: false }, undefined]);
    // A page without a list of sections has the menu itself, and goes to the list once the template is in the recycle bin.
    Object.assign(stored, { contentJson: null, content: '<p>ZZ</p><img src="data:image/png;base64,iVBORw0KGgo=">' });
    expect(renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }))).toContain("menu:t1:false::bin:/setup/templates<");
    Object.assign(stored, { contentJson: { type: "doc", content: [] }, content: undefined });
    Object.assign(grants, { create: true, update: true, delete: false });
  });

  it("has Use this one as a button, not in the menu, on a version waiting to take its Word template's place", async () => {
    change.kind = "use";
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));
    expect(html).toContain("button:use");
    expect(shown.props!.switchKind).toBeUndefined();
    change.kind = "off";
  });
});

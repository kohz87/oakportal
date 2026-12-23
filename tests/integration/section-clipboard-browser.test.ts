import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { listRefs } from "@/lib/templates/sections/list-refs";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The template editor's text in a real Chrome, with its real clipboard and keyboard: skipped when Chrome is not installed. The other paste
// tests (section-editing.invariants.test.ts) put the content in directly. No server and no network: the page is made from a string.
const PAGE_CODE = `
  import { Editor } from "@tiptap/core";
  import { buildEditorExtensions } from "@/components/editor/editor-extensions";
  window.open_ = (id, content) => { window[id] = new Editor({ element: document.getElementById("box-" + id), extensions: buildEditorExtensions({ sections: true }), content }); };
`;
const text = (value: string): TiptapNode => ({ type: "text", text: value });
const para = (...content: TiptapNode[]): TiptapNode => ({ type: "paragraph", attrs: { textAlign: null }, content });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "Part " + id, "on"), ...attrs }, content });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const FIRST = { use: "off", repeat: "contacts", rule: { field: "nominee", op: "equals", value: 'Yes <b> "x"' } } as const;
const START = doc(section("a", FIRST, para(text("ZZ one "), { type: "oakRef", attrs: { sectionId: "a" } })), section("b", {}, para(text("ZZ two"))));
// A setting nobody made is null in the editor and left out elsewhere: the same thing, whichever settings there are.
const said = (value: unknown): unknown => JSON.parse(JSON.stringify(value, (_key, one: unknown) => (one === null ? undefined : one)));
type PageEditor = { destroy(): void; getJSON(): object; commands: { focus(place: string): boolean }; view: { hasFocus(): boolean } };
type Win = Record<"one" | "two", PageEditor | undefined> & { open_(id: string, content: object): void };
type Box = "one" | "two";

describe.skipIf(!existsSync(chromePath()))("copying sections with the real clipboard", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    const bundle = await build({ stdin: { contents: PAGE_CODE, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "iife", platform: "browser", alias: { "@": resolve("src") }, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" });
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    await page.setContent('<div id="box-one"></div><div id="box-two"></div>');
    await page.addScriptTag({ content: bundle.outputFiles[0]!.text });
  });
  afterAll(() => browser?.close());

  const open = (id: Box, content: TiptapNode) => page.evaluate((at, json) => {
    const win = window as unknown as Win;
    win[at]?.destroy();
    win.open_(at, json);
  }, id, content as object);
  const json = (id: Box) => page.evaluate((at) => (window as unknown as Win)[at]!.getJSON(), id) as Promise<TiptapNode>;
  // Chrome does the clipboard keys itself, so each names its command; Ctrl+A and Ctrl+Z are the editor's own.
  const press = async (key: "a" | "c" | "x" | "v" | "z") => {
    const command = { a: null, c: "copy", x: "cut", v: "paste", z: null }[key];
    await page.keyboard.down("Control");
    await page.keyboard.press(key, command ? { commands: [command] } : {});
    await page.keyboard.up("Control");
  };
  // The editor takes the focus a frame later, and the keys must not come before that.
  const focus = async (id: Box, where: "start" | "end") => {
    await page.evaluate((at, place) => void (window as unknown as Win)[at]!.commands.focus(place), id, where);
    await page.waitForFunction((at) => (window as unknown as Win)[at]!.view.hasFocus(), {}, id);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  };
  const sections = (node: TiptapNode) => (node.content ?? []).filter((one) => one.type === "oakSection");

  it("a template copied whole into another keeps its sections, settings and references", async () => {
    await open("one", START);
    await open("two", { type: "doc", content: [{ type: "paragraph" }] });
    await focus("one", "start");
    await press("a");
    await press("c");
    await focus("two", "start");
    await press("a");
    await press("v");
    const pasted = await json("two");
    expect(findTemplateDocProblem(pasted)).toBeNull();
    expect(said(sections(pasted).map((one) => one.attrs))).toEqual(said(START.content!.map((one) => one.attrs)));
    expect(listRefs(pasted)).toEqual(["a"]);
  });

  it("pasted into the same template, no two sections share an id, none sits in another, and one undo takes it back", async () => {
    await open("one", START);
    await focus("one", "start");
    await press("a");
    await press("c");
    await focus("one", "end");
    await press("v");
    const now = await json("one");
    expect(findTemplateDocProblem(now)).toBeNull();
    expect(JSON.stringify(now).match(/ZZ one/g)).toHaveLength(2);
    expect(sections(now).slice(0, 2).map((one) => one.attrs?.id)).toEqual(["a", "b"]);
    await press("z");
    expect(said(await json("one"))).toEqual(said({ ...START, attrs: {} }));
  });

  it("cut and pasted back, a template is as it was; what is typed goes into the section", async () => {
    await open("one", START);
    await focus("one", "start");
    await press("a");
    await press("x");
    expect(JSON.stringify(await json("one"))).not.toContain("ZZ one");
    await press("v");
    expect(said(sections(await json("one")).map((one) => one.attrs))).toEqual(said(START.content!.map((one) => one.attrs)));
    await focus("one", "end");
    await page.keyboard.type(" more");
    const typed = await json("one");
    expect(JSON.stringify(sections(typed).at(-1))).toContain("ZZ two more");
    expect(findTemplateDocProblem(typed)).toBeNull();
  });
});

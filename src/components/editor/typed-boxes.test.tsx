import { existsSync } from "node:fs";
import { build } from "esbuild";
import { chromium, type Browser, type Page } from "playwright-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";

// Real React and a real page: only there does a menu close before the box in it hears that it was left. Needs a Chromium binary; skipped when it is not there. Nothing is fetched.
const PAGE = `
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { useEditor, EditorContent } from "@tiptap/react";
import { ToastProvider } from "./src/components/ui/Toast";
import { SpacingMenu } from "./src/components/editor/SpacingMenu";
import { buildEditorExtensions } from "./src/components/editor/editor-extensions";
import { PageMarginFields } from "./src/app/(staff)/setup/templates/[id]/_components/PageMarginFields";
function Screen() {
  const [margins, setMargins] = useState({ top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 });
  const editor = useEditor({ extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content: [{ type: "oakSection", attrs: { id: "a", title: "ZZ", use: "required", rule: null, numbered: false, pageBreakBefore: false, repeat: null }, content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ words" }] }] }] }, onUpdate: ({ editor }) => (window.look = editor.getJSON().content[0].content[0].attrs.look) });
  window.margins = margins;
  return editor ? <><SpacingMenu editor={editor} /><button>Outside</button><EditorContent editor={editor} /><PageMarginFields value={margins} workspace={margins} onChange={setMargins} /></> : null;
}
createRoot(document.getElementById("root")!).render(<ToastProvider><Screen /></ToastProvider>);
`;

describe.runIf(existsSync(chromePath()))("what somebody types in a box of the template editor", () => {
  let browser: Browser;
  let page: Page;
  let script = "";
  beforeAll(async () => {
    const [bundle, started] = await Promise.all([
      build({ stdin: { contents: PAGE, loader: "tsx", resolveDir: process.cwd() }, bundle: true, write: false, jsx: "automatic", tsconfig: "tsconfig.json", logLevel: "silent", define: { "process.env.NODE_ENV": '"production"', "process.env": "{}", __dirname: '""' } }),
      chromium.launch({ executablePath: chromePath(), args: ["--no-sandbox"] }),
    ]);
    script = bundle.outputFiles[0]!.text;
    browser = started;
  }, 60_000);
  afterAll(() => browser?.close());
  beforeEach(async () => {
    await page?.close();
    page = await browser.newPage();
    await page.setContent('<!doctype html><div id="root"></div>');
    await page.addScriptTag({ content: script });
  });
  const read = (name: string) => page.evaluate((key) => (window as unknown as Record<string, unknown>)[key] ?? null, name);
  const type = async (label: string, text: string) => {
    await page.getByRole("button", { name: "Spacing" }).click();
    await page.getByLabel(label).fill(text);
  };
  const isClosed = () => page.getByRole("group", { name: "Spacing" }).waitFor({ state: "detached" });

  it.each([["Tab stops (pt)", "144, 72", { tabs: [72, 144] }], ["Space before (pt)", "12", { before: 12 }]])("%s: is kept when the person clicks beside the menu, and dropped with Escape", async (label, text, look) => {
    await type(label, text);
    await page.keyboard.press("Escape");
    await isClosed();
    expect(await read("look")).toBeNull();
    await type(label, text);
    await page.getByRole("button", { name: "Outside" }).click();
    await isClosed();
    expect(await read("look")).toEqual(look);
  });

  it("says that tab stops were not changed, also when the menu closes", async () => {
    await type("Tab stops (pt)", "0, 72");
    await page.getByRole("button", { name: "Outside" }).click();
    await page.getByText("The tab stops were not changed. Type up to 40 numbers above 0 and up to 1200, in points").waitFor();
    expect(await read("look")).toBeNull();
  });

  it("takes a margin of 90 mm, and says what is wrong with one of 120", async () => {
    const top = page.getByLabel("Top (mm)");
    await top.fill("90");
    await top.press("Enter");
    expect(await read("margins")).toMatchObject({ top: 90 });
    await top.fill("120");
    await top.press("Enter");
    await page.getByText("Type a number from 0 to 100. It is 90 mm again.").waitFor();
    expect(await top.inputValue()).toBe("90");
    await top.fill("80");
    await top.press("Enter");
    expect([await page.getByRole("alert").count(), await read("margins")]).toMatchObject([0, { top: 80 }]);
  });
});

import type { Page } from "puppeteer-core";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { showScreenCode } from "./show-screen-code";

export type TemplateScreenProps = { contentJson: TiptapNode; pageSize?: string; isNew?: boolean; userId?: string; library?: { numbered: boolean; numberStop?: boolean; heading?: string }; margins?: { top: number; right: number; bottom: number; left: number } };

const PAGE_CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { DocumentFontsProvider } from "@/components/editor/DocumentFontsProvider";
  import { LibraryEditor } from "@/components/editor/LibraryEditor";
  import { TemplateEditor } from "@/app/(staff)/setup/templates/[id]/_components/TemplateEditor";
  import { TemplateVersionProvider } from "@/app/(staff)/setup/templates/[id]/_components/TemplateVersionProvider";
  let root;
  window.sent = [];
  window.openScreen = ({ contentJson, pageSize = "A4", isNew = false, userId = "zz-user", library, margins = { top: 25, right: 20, bottom: 25, left: 20 } }) => {
    root?.unmount();
    root = createRoot(document.getElementById("app"));
    const template = { id: "zz", name: "ZZ UX TEST letter", description: null, category: "LETTER", pageSize, contentJson };
    root.render(<AppRouterContext.Provider value={{ push() {}, refresh() {} }}><ToastProvider><DocumentFontsProvider fonts={["arial", "times", "calibri", "cambria", "georgia"]}>
      {library
        ? <LibraryEditor initial={JSON.stringify(contentJson)} onChange={(json) => void (window.typed = json)} sections={[]} heading="" {...library} side={() => <section className="card">ZZ UX TEST settings</section>} />
        : <TemplateVersionProvider version={3}><TemplateEditor template={template} partials={[]} specs={[]} workspaceMargins={margins} isNew={isNew} userId={userId} /></TemplateVersionProvider>}
    </DocumentFontsProvider></ToastProvider></AppRouterContext.Provider>);
  };
`;
// The server's answer to a save: the refusal the test prepared, else done.
const SAVE = `export const saveTemplateAction = async (_, data) => { window.sent.push(Object.fromEntries(data)); return window.refuse ? structuredClone(window.refuse) : { ok: true, savedAt: "25 Dec 2026, 11:00", seen: { version: 4, draftSavedAt: null } }; };`;

// Puts the template editor, or (with library) the editor of a section of the library, with the app's own styles on a page made from a string: no server and no network. Returns a way to open a text on it, and
// one to load the page again, which keeps what the browser remembers.
export async function openTemplateScreen(page: Page): Promise<{ open: (props: TemplateScreenProps) => Promise<void>; reload: () => Promise<void> }> {
  const reload = await showScreenCode(page, { code: PAGE_CODE, action: (name) => (name === "save-template-action" ? SAVE : "export const getClauseWordingAction = async () => ({});"), address: "/setup/templates/zz" });
  await reload();
  const open = async (props: TemplateScreenProps) => {
    await page.evaluate((json) => (window as unknown as { openScreen(props: unknown): void }).openScreen(JSON.parse(json)), JSON.stringify(props));
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((done) => setTimeout(done, 80));
    });
  };
  return { open, reload };
}

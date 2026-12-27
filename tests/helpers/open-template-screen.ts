import type { Page } from "puppeteer-core";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LibrarySection } from "@/server/templates/library/list-library-sections";
import { showScreenCode } from "./show-screen-code";

type Margins = { top: number; right: number; bottom: number; left: number };
export type TemplateScreenProps = {
  contentJson: TiptapNode;
  pageSize?: string;
  margins?: Margins;
  /** The sections of the library the template's page can add, and the wording of those it has. */
  sections?: readonly LibrarySection[];
  words?: Record<string, TiptapNode>;
  turned?: boolean;
  /** What the page says about an older template. */
  notes?: string[];
  canEdit?: boolean;
  /** Shows the editor of a section of the library in its place. */
  library?: { numbered: boolean; numberStop?: boolean; heading?: string };
};

const PAGE_CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { DocumentFontsProvider } from "@/components/editor/DocumentFontsProvider";
  import { LibraryEditor } from "@/components/editor/LibraryEditor";
  import { PreviewWithSections } from "@/app/(staff)/setup/templates/[id]/_components/PreviewWithSections";
  import { TemplateEditor } from "@/app/(staff)/setup/templates/[id]/_components/TemplateEditor";
  import { TemplateVersionProvider } from "@/app/(staff)/setup/templates/[id]/_components/TemplateVersionProvider";
  let root;
  window.sent = [];
  window.openScreen = ({ contentJson, pageSize = "A4", sections = [], words = {}, turned = false, notes = [], canEdit = true, library, margins = { top: 25, right: 20, bottom: 25, left: 20 } }) => {
    root?.unmount();
    root = createRoot(document.getElementById("app"));
    const template = { id: "zz", name: "ZZ UX TEST letter", description: null, category: "LETTER", pageSize, isActive: true };
    root.render(<AppRouterContext.Provider value={{ push() {}, refresh() {} }}><ToastProvider><DocumentFontsProvider fonts={["arial", "times", "calibri", "cambria", "georgia"]}>
      {library
        ? <LibraryEditor initial={JSON.stringify(contentJson)} onChange={(json) => void (window.typed = json)} sections={[]} canEdit heading="" {...library} side={() => <section className="card">ZZ UX TEST settings</section>} />
        : <TemplateVersionProvider version={3}><TemplateEditor template={template} doc={contentJson} turned={turned} notes={notes} library={sections} words={words} specs={[]} workspaceMargins={margins} can={{ update: canEdit, duplicate: canEdit, delete: canEdit, share: canEdit }} actions={<PreviewWithSections href="/setup/templates/zz/preview" />} fieldTypes={<section className="card">ZZ UX TEST types</section>} /></TemplateVersionProvider>}
    </DocumentFontsProvider></ToastProvider></AppRouterContext.Provider>);
  };
`;
// The server's answer to a save: the refusal the test prepared, else done.
const SAVE = `export const saveTemplateAction = async (data) => { window.sent.push(data); return window.refuse ? structuredClone(window.refuse) : { ok: true, seen: { version: 4, draftSavedAt: null } }; };`;

// The wording of every section of the library is one line with its name, and comes a moment later, as from a server; what is put in the library gets the name zz_shared, leaves its heading above the link as the server does, and is refused as the server does when it is not plain data.
const ACTIONS: Record<string, string> = {
  "save-template-action": SAVE,
  // As the server decides without a sample company, unless the test says otherwise in window.decisions.
  "decide-preview-sections-action": `import { decideSections } from "@/lib/templates/sections/decide-sections"; export const decidePreviewSectionsAction = async (sections) => ({ ok: true, decisions: window.decisions ?? decideSections(sections.map((attrs) => ({ attrs })), { values: {} }) });`,
  // What the library says now: the wording a test put in window.fresh, else what the page was opened with.
  "refresh-section-wordings-action": `export const refreshSectionWordingsAction = async (id, names) => { window.asked = names; return window.fresh ? { ok: true, words: window.fresh } : { ok: false }; };`,
  "load-section-wordings-action": `export const loadSectionWordingsAction = async (names) => (await new Promise((done) => setTimeout(done, 5)), { ok: true, words: Object.fromEntries(names.map((name) => [name, window.fresh?.[name] ?? { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ wording of " + name + "." }] }] }])) });`,
  "share-section-action": `import { splitHeading } from "@/lib/templates/library/split-heading"; const parts = ({ attrs, content }) => attrs.numbered ? splitHeading(content, attrs.title) : { above: [], body: content }; const isPlain = (one) => typeof one !== "object" || one === null || ((Array.isArray(one) || Object.getPrototypeOf(one) === Object.prototype) && Object.values(one).every(isPlain)); export const shareSectionAction = async (id, section) => (window.shares = (window.shares ?? 0) + 1, await new Promise((done) => setTimeout(done, window.shareWait ?? 0)), window.shareRefuses) ? { ok: false, error: window.shareRefuses } : !isPlain(section) ? { ok: false, error: "The document holds something that is not plain data." } : ({ ok: true, name: "zz_shared", wording: { type: "doc", content: parts(section).body }, content: [...parts(section).above, { type: "paragraph", content: [{ type: "text", text: "{{> zz_shared}}" }] }] });`,
};

// Puts the template editor, or (with library) the editor of a section of the library, with the app's own styles on a page made from a string: no server and no network. Returns a way to open a text on it.
export async function openTemplateScreen(page: Page): Promise<{ open: (props: TemplateScreenProps) => Promise<void> }> {
  await (await showScreenCode(page, { code: PAGE_CODE, action: (name) => ACTIONS[name] ?? "module.exports = {};", address: "/setup/templates/zz" }))();
  const open = async (props: TemplateScreenProps) => {
    await page.evaluate((json) => (window as unknown as { openScreen(props: unknown): void }).openScreen(JSON.parse(json)), JSON.stringify(props));
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((done) => setTimeout(done, 80));
    });
  };
  return { open };
}

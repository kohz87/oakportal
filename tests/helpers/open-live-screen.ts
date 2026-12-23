import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { build, type Plugin } from "esbuild";
import type { Page } from "puppeteer-core";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { Party } from "@/lib/templates/party/party-types";

export type LiveScreenProps = { live: LiveDocument; made: LiveDocument | null; source: CompanySource | null; lists?: Record<string, Party[]>; picks?: Record<string, unknown> };

const EDIT = "@/app/(staff)/documents/generated/[id]/edit/";
const PAGE_CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { DocumentFontsProvider } from "@/components/editor/DocumentFontsProvider";
  import { LiveEditor } from "${EDIT}_components/LiveEditor";
  let root;
  window.saves = [];
  window.went = [];
  window.openScreen = (props) => {
    root?.unmount();
    window.saves = [];
    window.went = [];
    window.asked = [];
    window.hold = null;
    window.picks = props.picks ?? {};
    root = createRoot(document.getElementById("app"));
    root.render(<AppRouterContext.Provider value={{ push(href) { window.went.push(href); } }}><ToastProvider><DocumentFontsProvider fonts={["arial", "times", "calibri", "cambria", "georgia"]}><LiveEditor documentId="zz" revision={1} number={1} userId="zz-user" names={{ "zz-user": "ZZ Marcus" }} {...props} /></DocumentFontsProvider></ToastProvider></AppRouterContext.Provider>);
  };
`;
// The server actions, as they answer: a save gives the next version, a pick what the test prepared.
const ACTIONS: Record<string, string> = {
  "save-live-document-action": `export const saveLiveDocumentAction = async (input) => { if (window.refuse) return { ok: false, error: window.refuse, fieldErrors: {} }; window.saves.push(input); await window.hold; return { ok: true, revision: input.revision + 1, number: input.revision + 1 }; };`,
  "pick-live-answer-action": `export const pickLiveAnswerAction = async ({ answer }) => (window.asked.push(answer), { ok: true, values: window.picks[answer.person ?? answer.fee] });`,
  "pick-live-people-action": `export const pickLivePeopleAction = async ({ person }) => (window.picks[person] ? { ok: true, people: window.picks[person] } : { ok: false, error: "ZZ has left.", fieldErrors: {} });`,
  "search-party-contacts-action": `export const searchPartyContactsAction = async () => ({ ok: true, parties: [] });`,
};
const actions: Plugin = {
  name: "no-server",
  setup(on) {
    on.onResolve({ filter: /\/actions\/[a-z-]+-action$/ }, ({ path }) => ({ path: path.split("/").at(-1)!, namespace: "action" }));
    on.onLoad({ filter: /.*/, namespace: "action" }, ({ path }) => ({ contents: ACTIONS[path] }));
  },
};

// Puts the screen of a live document, with the app's own styles, on a page made from a string: no server and no network. Returns a way to
// open a document on it.
export async function openLiveScreen(page: Page): Promise<(props: LiveScreenProps) => Promise<void>> {
  const { outputFiles } = await build({
    stdin: { contents: PAGE_CODE, resolveDir: process.cwd(), loader: "tsx" },
    bundle: true, write: false, outdir: "out", format: "iife", platform: "browser", jsx: "automatic", plugins: [actions], external: ["*.woff2", "*.png", "*.svg", "/document-fonts/*"],
    alias: { "@": resolve("src") }, define: { "process.env.NODE_ENV": '"production"', "process.env.__NEXT_ROUTER_BASEPATH": '""' }, logLevel: "error",
  });
  const code = (end: string) => outputFiles.find((file) => file.path.endsWith(end))?.text ?? "";
  // An address of its own, answered here, so that links lead somewhere, as do the document fonts; every other request is dropped.
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    const font = /\/document-fonts\/(Liberation|Carlito|Caladea|Gelasio)[A-Za-z-]+\.ttf$/.test(request.url());
    if (request.isNavigationRequest()) void request.respond({ contentType: "text/html", body: "" });
    else if (font) void request.respond({ contentType: "font/ttf", body: readFileSync(resolve("assets/fonts", basename(request.url()))) });
    else void request.abort();
  });
  await page.goto("http://zz.test/documents/generated/zz/edit");
  await page.setContent('<!doctype html><body><main id="app" style="max-width:1290px;margin:0 auto;padding:24px 16px"></main></body>');
  await page.addStyleTag({ content: code(".css") });
  await page.addScriptTag({ content: "window.process={env:{}};" + code(".js") });
  return async (props) => {
    await page.evaluate((json) => (window as unknown as { openScreen(props: unknown): void }).openScreen(JSON.parse(json)), JSON.stringify(props));
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await page.evaluate(() => new Promise((done) => setTimeout(done, 60)));
  };
}

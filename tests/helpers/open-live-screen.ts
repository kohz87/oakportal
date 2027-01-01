import type { Page } from "puppeteer-core";
import type { DocumentTab } from "@/components/ui/document-tab-types";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { Paper } from "@/lib/templates/margins/paper";
import type { Party } from "@/lib/templates/party/party-types";
import type { SamePerson } from "@/server/companies/same-person/load-same-person";
import { showScreenCode } from "./show-screen-code";

export type LiveScreenProps = { live: LiveDocument; made: LiveDocument | null; source: CompanySource | null; lists?: Record<string, Party[]>; everyone?: Party[]; picks?: Record<string, unknown>; paper?: Paper; mended?: boolean; dateNotice?: string | null; agreementDate?: { canGive: boolean } | null; dateInstead?: { text: string; forWords: boolean } | null; stops?: string[]; companyId?: string; same?: SamePerson; title?: string; tabs?: DocumentTab[] };

const EDIT = "@/app/(staff)/documents/generated/[id]/edit/";
const PAGE_CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { DocumentTabs } from "@/components/ui/DocumentTabs";
  import { ToastProvider } from "@/components/ui/Toast";
  import { DocumentFontsProvider } from "@/components/editor/DocumentFontsProvider";
  import { DraftStops } from "@/app/(staff)/documents/generate/_components/DraftStops";
  import { LiveEditor } from "${EDIT}_components/LiveEditor";
  let root;
  window.saves = [];
  window.went = [];
  // The documents made with it as tabs above, as DraftWorkflowDesk has them.
  const InTabs = ({ tabs, children }) => tabs ? <div className="draft-desk"><DocumentTabs documents={tabs} current={tabs[0].id} panelId="fill-panel" onSelect={() => {}} /><div id="fill-panel" role="tabpanel">{children}</div></div> : children;
  window.openScreen = ({ tabs, ...props }) => {
    root?.unmount();
    window.saves = [];
    window.went = [];
    window.asked = [];
    window.hold = null;
    window.picks = props.picks ?? {};
    window.same = props.same;
    root = createRoot(document.getElementById("app"));
    root.render(<AppRouterContext.Provider value={{ push(href) { window.went.push(href); }, refresh() { window.went.push("refresh"); } }}><ToastProvider><DocumentFontsProvider fonts={["arial", "times", "calibri", "cambria", "georgia"]}><DraftStops stops={props.stops ?? []} /><InTabs tabs={tabs}><LiveEditor documentId="zz" title="ZZ UX TEST Document" revision={1} number={1} userId="zz-user" names={{ "zz-user": "ZZ Marcus" }} paper={{ pageSize: "A4", margins: { top: 25, right: 20, bottom: 25, left: 20 } }} {...props} /></InTabs></DocumentFontsProvider></ToastProvider></AppRouterContext.Provider>);
  };
`;
// The server actions, as they answer: a save gives the next version, a pick what the test prepared.
const ACTIONS: Record<string, string> = {
  "save-live-document-action": `export const saveLiveDocumentAction = async (input) => { if (window.refuse) return { ok: false, error: window.refuse, fieldErrors: {} }; window.saves.push(input); await window.hold; return { ok: true, revision: input.revision + 1, number: input.revision + 1, ...(window.stored ? { date: window.stored } : {}) }; };`,
  "give-effective-date-action": `export const giveEffectiveDateAction = async ({ day, unlock }) => (window.asked.push(unlock ? day + " unlock" : day), window.refuse ? { ok: false, error: window.refuse, fieldErrors: {} } : window.finalised && !unlock ? { ok: true, asks: window.finalised, unlocked: null } : { ok: true, asks: null, unlocked: window.finalised ?? null });`,
  "pick-live-answer-action": `export const pickLiveAnswerAction = async ({ answer }) => (window.asked.push(answer), { ok: true, values: window.picks[answer.person ?? answer.fee] });`,
  "pick-live-people-action": `export const pickLivePeopleAction = async ({ person }) => (window.picks[person] ? { ok: true, people: window.picks[person] } : person.startsWith("new:") && window.picks["new:"] ? { ok: true, people: window.picks["new:"].map((one) => ({ ...one, key: person })) } : { ok: false, error: "ZZ has left.", fieldErrors: {} });`,
  "load-section-picks-action": `export const loadSectionPicksAction = async () => ({ ok: true, sections: window.library ?? [] });`,
  "pick-live-sections-action": `export const pickLiveSectionsAction = async (input) => (window.asked.push(input), window.piece ? { ok: true, section: window.piece } : { ok: false, error: "ZZ not prepared.", fieldErrors: {} });`,
  "load-same-person-action": `export const loadSamePersonAction = async () => (window.same ? { ok: true, known: window.same } : { ok: false, error: "ZZ not prepared.", fieldErrors: {} });`,
  "join-same-person-action": `export const joinSamePersonAction = async ({ keys }) => { const { name } = window.same.questions.find((one) => one.keys.join() === keys.join()); window.asked.push(keys); window.same = { ...window.same, questions: [] }; return { ok: true, joined: { joinId: "j1", name, contactId: "c1", entryKeys: keys } }; };`,
  "undo-same-person-action": `export const undoSamePersonAction = async () => ({ ok: true });`,
  "search-party-contacts-action": `export const searchPartyContactsAction = async () => ({ ok: true, parties: window.picks.found ?? [] });`,
};

// Puts the screen of a live document, with the app's own styles, on a page made from a string: no server and no network. Returns a way to
// open a document on it.
export async function openLiveScreen(page: Page): Promise<(props: LiveScreenProps) => Promise<void>> {
  await (await showScreenCode(page, { code: PAGE_CODE, action: (name) => ACTIONS[name]!, address: "/documents/generate?document=zz" }))();
  return async (props) => {
    await page.evaluate((json) => (window as unknown as { openScreen(props: unknown): void }).openScreen(JSON.parse(json)), JSON.stringify(props));
    await page.waitForSelector(".tpl-paper .ProseMirror");
    await page.evaluate(() => new Promise((done) => setTimeout(done, 60)));
  };
}
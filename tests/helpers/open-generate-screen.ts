import { randomUUID } from "node:crypto";
import type { Page } from "puppeteer-core";
import type { OpenedGeneratePageProps as GeneratePageProps } from "@/app/(staff)/documents/generate/_components/OpenedGeneratePage";
import { draftClashResult } from "@/app/(staff)/documents/generate/_lib/draft-clash-result";
import type { MakeBatchEnvelopeInput } from "@/app/(staff)/documents/generate/actions/make-batch-envelope-action";
import type { StartBatchInput } from "@/app/(staff)/documents/generate/actions/start-generation-batch-action";
import type { Ctx } from "@/lib/ctx/types";
import { errorToForm } from "@/lib/error-to-form";
import { joinSamePerson } from "@/server/companies/same-person/join-same-person";
import { loadSamePerson } from "@/server/companies/same-person/load-same-person";
import { undoSamePerson } from "@/server/companies/same-person/undo-same-person";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { searchPartyContacts } from "@/server/generation/people/search-party-contacts";
import { mayStartAgreement } from "@/server/agreements/may-start-agreement";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { makeDraftOnce } from "@/server/generation/make-draft-once";
import { newerTemplateHelps } from "@/server/generation/sections/newer-template-helps";
import { renewBatchItem } from "@/server/generation/sections/renew-batch-item";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { pickSetupAnswer } from "@/server/generation/setup/pick-setup-answer";
import { pickSetupPeople } from "@/server/generation/setup/pick-setup-people";
import { loadCompanySummaries } from "@/server/generation/sources/load-company-summaries";
import { envelopeFailure, type EnvelopeFailure } from "@/server/generation/signing/envelope-failure";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { readSetupSeal } from "@/server/generation/signing/read-setup-seal";
import { remakeBatchDraft } from "@/server/generation/signing/remake-batch-draft";
import { startPageBatch } from "@/server/generation/start-page-batch";
import { listLibrarySections } from "@/server/templates/library/list-library-sections";
import { showScreenCode } from "./show-screen-code";

// The frame of the app around it, for what is measured from the top or the foot of the window.
const SHELL_CODE = `
  import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
  import { AppShell } from "@/components/shell/AppShell";
  const query = new URLSearchParams();
  const none = async () => {};
  document.getElementById("app").className = "";
  const frame = (screen) => <PathnameContext.Provider value="/documents/generate"><SearchParamsContext.Provider value={query}>
    <AppShell user={{ name: "ZZ Preparer", role: "Staff" }} workspaces={[{ id: "zz", name: "ZZ UX TEST" }]} currentWorkspaceId="zz" onSwitchWorkspace={none} companies={[]} currentCompanyId="all" badges={{}} notifications={[]} notificationScope="zz:zz" signOut={none} newItems={[]}>{screen}</AppShell>
  </SearchParamsContext.Provider></PathnameContext.Provider>;
`;

const PAGE_CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { DocumentFontsProvider } from "@/components/editor/DocumentFontsProvider";
  import { GeneratePage } from "@/app/(staff)/documents/generate/_components/GeneratePage";
  window.went = [];
  let root = null, wasLeft = false;
  // The router keeps a page that was left as it was read, and reads the one on the screen again when it is told to.
  const refresh = async () => { if (wasLeft && root) { const props = JSON.parse(await window.readAgain(location.search)); if (root) window.openScreen(props); } };
  window.leaveScreen = () => { root.unmount(); root = null; wasLeft = true; };
  window.openScreen = (props) => (root ??= createRoot(document.getElementById("app"))).render(
    <AppRouterContext.Provider value={{ push(href) { window.went.push(href); }, replace(href) { window.went.push(href); }, refresh() { void refresh(); }, prefetch() {} }}><ToastProvider><DocumentFontsProvider fonts={["arial", "times", "calibri", "cambria", "georgia"]}>{frame(<GeneratePage {...props} />)}</DocumentFontsProvider></ToastProvider></AppRouterContext.Provider>);
`;

// A link of the app does not load a page: the router is told, and a page that is already there stays as it is. By itself it would load one here, where there is no router of Next.
const LINK_CODE = `
  import { createElement } from "react";
  export default function Link({ prefetch, scroll, replace, onClick, ...rest }) {
    return createElement("a", { ...rest, onClick(event) {
      onClick?.(event);
      if (event.defaultPrevented || rest.target === "_blank") return;
      event.preventDefault();
      window.went.push(rest.href);
    } });
  }
`;

// No PDF can be drawn on this page.
const DRAW_CODE = `export const renderPdfPages = async () => 1;`;

export type GenerateScreen = {
  // Loads the page, or loads it again as a refresh does.
  open: (props?: Partial<GeneratePageProps>) => Promise<void>;
  // The names of the server actions asked so far, in order.
  asked: string[];
  // How many of them still have no answer.
  waiting: () => number;
  // The page as Resume opens it.
  resume: (draftId: string) => Promise<void>;
  // Another page of the app is opened from here.
  leave: () => Promise<void>;
  // Back at the page that was left: the router shows it as it was read when it was opened, or with other props when it was read since.
  again: (props?: Partial<GeneratePageProps>) => Promise<void>;
  // Set to have the server refuse an action.
  fail: ((name: string, input: unknown) => boolean) | null;
  // Set to have the answer of an action lost: the server does it, and the page never hears.
  lose: ((name: string, input: unknown) => boolean) | null;
  // Set while the server cannot be reached at all: it does nothing, and the page never hears.
  cut: boolean;
  // Set to have a company stop on its way to e-signing: its answer instead of the server's, null for the server's own.
  stop: ((input: MakeBatchEnvelopeInput) => Promise<EnvelopeFailure | null>) | null;
};

// Puts Generate documents on a page made from a string, with the real server functions behind its actions, for the person ctx() names: no server and no network.
export async function openGenerateScreen(page: Page, ctx: () => Ctx, isFramed = false): Promise<GenerateScreen> {
  const asked: string[] = [];
  let answered = 0;
  const screen: Pick<GenerateScreen, "fail" | "lose" | "cut" | "stop"> = { fail: null, lose: null, cut: false, stop: null };
  // As the real actions answer a window that is behind its draft.
  const clashed = async (err: unknown, draftId?: string) => (await draftClashResult(ctx(), err, draftId)) ?? Promise.reject(err);
  const answers: Record<string, (input: never) => Promise<object>> = {
    "open-setup-documents-action": async (input) => ({ opened: await openSetupDocuments(ctx(), input) }),
    "load-section-picks-action": async () => ({ sections: (await listLibrarySections(ctx())).map(({ name, label, kind, first, stop }) => ({ name, label, kind, first, ...(stop ? { stop } : {}) })) }),
    "pick-setup-answer-action": async (input) => ({ values: await pickSetupAnswer(ctx(), input) }),
    "pick-setup-people-action": async (input) => ({ people: await pickSetupPeople(ctx(), input) }),
    "load-same-person-action": async (input) => ({ known: await loadSamePerson(ctx(), input) }),
    "join-same-person-action": async (input) => ({ joined: await joinSamePerson(ctx(), input) }),
    "undo-same-person-action": async (input) => ({ parted: await undoSamePerson(ctx(), input) }),
    "search-party-contacts-action": async (input) => ({ parties: await searchPartyContacts(ctx(), input) }),
    "load-company-summaries-action": async (input) => ({ values: await loadCompanySummaries(ctx(), input) }),
    "save-wizard-draft-action": async (input) => {
      const saved = await saveWizardDraft(ctx(), input).catch((err: unknown) => clashed(err, (input as { id?: string }).id));
      return "clash" in saved ? saved : { id: saved.id, savedAt: saved.updatedAt.toISOString() };
    },
    "start-generation-batch-action": async ({ draft, sendKey, ...input }: StartBatchInput) => startPageBatch(ctx(), input, sendKey, draft).catch((err: unknown) => clashed(err, draft?.id)),
    "read-setup-seal-action": async (input) => ({ seal: await readSetupSeal(ctx(), input) }),
    // Its failure also names the draft envelope it left, as the real action does.
    "make-batch-envelope-action": async (input: MakeBatchEnvelopeInput) => {
      const stopped = await screen.stop?.(input);
      if (stopped) return { ok: false, error: "ZZ stopped by the test.", fieldErrors: {}, ...stopped };
      return makeBatchEnvelope(ctx(), input).catch(async (err: unknown) => ({ ...errorToForm(err, "Action failed"), ok: false, ...(await envelopeFailure(ctx(), input, err)) }));
    },
    "remake-batch-draft-action": async (input) => remakeBatchDraft(ctx(), input),
    // As the real action, a draft that isn't made says whether its template as it is now is the way on.
    "generate-batch-item-action": async (input: { batchId: string; itemId: string }) => {
      const result = await makeDraftOnce(ctx(), input).catch((err: unknown) => ({ ok: false, status: "FAILED", ...errorToForm(err, "Action failed") }));
      const templateNow = result.status === "GENERATED" ? null : await newerTemplateHelps(ctx(), input);
      return { ...result, ...(templateNow === null ? {} : { templateNow }) };
    },
    "renew-batch-item-action": async (input) => renewBatchItem(ctx(), input).then(() => ({})),
  };
  const ask = async (name: string, json: string) => {
    if (screen.cut) throw new Error("ZZ no connection.");
    if (screen.fail?.(name, JSON.parse(json))) return JSON.stringify({ ok: false, error: "ZZ refused by the test.", fieldErrors: {} });
    const answer = answers[name];
    if (!answer) return JSON.stringify({ ok: false, error: name + " is not part of this test.", fieldErrors: {} });
    const lost = screen.lose?.(name, JSON.parse(json)) ?? false;
    const result = await answer(JSON.parse(json) as never).then((given) => ({ ok: true, ...given }), (err: unknown) => ({ ok: false, ...errorToForm(err, "Action failed") }));
    if (lost) throw new Error("ZZ the answer was lost.");
    return JSON.stringify(result);
  };
  await page.exposeFunction("askServer", (name: string, json: string) => {
    asked.push(name);
    return ask(name, json).finally(() => answered++);
  });
  const load = await showScreenCode(page, {
    code: (isFramed ? SHELL_CODE : "const frame = (screen) => screen;") + PAGE_CODE,
    address: "/documents/generate",
    instead: { "render-pdf-pages": DRAW_CODE, "next/link": LINK_CODE, "search-company-options-action": "export const searchCompanyOptionsAction = async () => [];" },
    action: (name) => "export const " + name.replace(/-([a-z])/g, (_all, letter: string) => letter.toUpperCase()) + " = async (input) => JSON.parse(await window.askServer(" + JSON.stringify(name) + ", JSON.stringify(input)));",
  });
  const read = async (props: Partial<GeneratePageProps>) => {
    const { templates, companies, presets } = await listGenerationSources(ctx());
    return { asked: randomUUID(), draft: props.resume?.id ?? null, templates, companies, presets, userId: ctx().userId, canStartAgreement: await mayStartAgreement(ctx()), ...props };
  };
  await page.exposeFunction("readAgain", async (search: string) => {
    const id = new URLSearchParams(search).get("draft");
    return JSON.stringify(await read(id ? { resume: await getWizardDraft(ctx(), id) } : {}));
  });
  let last: Awaited<ReturnType<typeof read>>;
  const show = async () => {
    await page.evaluate((json) => (window as unknown as { openScreen(props: unknown): void }).openScreen(JSON.parse(json)), JSON.stringify(last));
    await page.waitForSelector(".steps-line");
  };
  const open: GenerateScreen["open"] = async (props = {}) => {
    last = await read(props);
    await load();
    if (last.draft) await page.evaluate((id) => history.replaceState(null, "", "?draft=" + id), last.draft);
    await show();
  };
  const leave = () => page.evaluate(() => (window as unknown as { leaveScreen(): void }).leaveScreen());
  const again: GenerateScreen["again"] = async (props = {}) => {
    last = { ...last, ...props };
    await show();
  };
  return Object.assign(screen, { open, leave, again, asked, waiting: () => asked.length - answered, resume: async (id: string) => open({ resume: await getWizardDraft(ctx(), id) }) });
}

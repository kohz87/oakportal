import type { Page } from "puppeteer-core";
import type { GenerateWizardProps } from "@/app/(staff)/documents/generate/_components/GenerateWizard";
import type { SendBatchCompanyInput } from "@/app/(staff)/documents/generate/actions/send-batch-company-action";
import type { StartBatchInput } from "@/app/(staff)/documents/generate/actions/start-generation-batch-action";
import type { Ctx } from "@/lib/ctx/types";
import { errorToForm } from "@/lib/error-to-form";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { makeDraftOnce } from "@/server/generation/make-draft-once";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { pickSetupAnswer } from "@/server/generation/setup/pick-setup-answer";
import { pickSetupPeople } from "@/server/generation/setup/pick-setup-people";
import { loadCompanySummaries } from "@/server/generation/sources/load-company-summaries";
import { remakeBatchDraft } from "@/server/generation/signing/remake-batch-draft";
import { readSetupSigners } from "@/server/generation/signing/read-setup-signers";
import { sendBatchCompany } from "@/server/generation/signing/send-batch-company";
import { sendFailure, type SendFailure } from "@/server/generation/signing/send-failure";
import { startSigningBatch } from "@/server/generation/signing/start-signing-batch";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { listClauseChoices } from "@/server/templates/list-clause-choices";
import { showScreenCode } from "./show-screen-code";

const PAGE_CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { DocumentFontsProvider } from "@/components/editor/DocumentFontsProvider";
  import { GenerateWizard } from "@/app/(staff)/documents/generate/_components/GenerateWizard";
  window.went = [];
  window.openScreen = (props) => createRoot(document.getElementById("app")).render(
    <AppRouterContext.Provider value={{ push(href) { window.went.push(href); }, replace() {}, refresh() {}, prefetch() {} }}><ToastProvider><DocumentFontsProvider fonts={["arial", "times", "calibri", "cambria", "georgia"]}><GenerateWizard {...props} /></DocumentFontsProvider></ToastProvider></AppRouterContext.Provider>);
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

// No PDF can be drawn on this page. window.pdf says what the preview does instead: "draw" (as if it had), "wait" (until window.drawn() is called) or "fail".
const DRAW_CODE = `
  export const renderPdfPages = async (_src, _host, _signal, _failed, drawn) => {
    if (window.pdf === "fail") throw new Error("ZZ cannot be drawn");
    if (window.pdf === "wait") await new Promise((done) => (window.drawn = done));
    drawn?.();
    return 1;
  };
`;

export type GenerateScreen = {
  // Loads the page, or loads it again as a refresh does.
  open: (props?: Partial<GenerateWizardProps>) => Promise<void>;
  // The names of the server actions asked so far, in order.
  asked: string[];
  // How many of them still have no answer.
  waiting: () => number;
  // The page as Resume opens it.
  resume: (draftId: string) => Promise<void>;
  // Set to have the server refuse an action.
  fail: ((name: string, input: unknown) => boolean) | null;
  // Set to have the answer of an action lost: the server does it, and the page never hears.
  lose: ((name: string, input: unknown) => boolean) | null;
  // Set to have a company stop on its way to e-signing: its answer instead of the server's, null for the server's own.
  stop: ((input: SendBatchCompanyInput) => Promise<SendFailure | null>) | null;
};

// Puts Generate documents on a page made from a string, with the real server functions behind its actions, for the person ctx() names: no server and no network.
export async function openGenerateScreen(page: Page, ctx: () => Ctx): Promise<GenerateScreen> {
  const asked: string[] = [];
  let answered = 0;
  const screen: Pick<GenerateScreen, "fail" | "lose" | "stop"> = { fail: null, lose: null, stop: null };
  const answers: Record<string, (input: never) => Promise<object>> = {
    "open-setup-documents-action": async (input) => ({ opened: await openSetupDocuments(ctx(), input) }),
    "list-clause-choices-action": async () => ({ clauses: await listClauseChoices(ctx()) }),
    "pick-setup-answer-action": async (input) => ({ values: await pickSetupAnswer(ctx(), input) }),
    "pick-setup-people-action": async (input) => ({ people: await pickSetupPeople(ctx(), input) }),
    "load-company-summaries-action": async (input) => ({ values: await loadCompanySummaries(ctx(), input) }),
    "save-wizard-draft-action": async (input) => ({ id: (await saveWizardDraft(ctx(), input)).id }),
    "start-generation-batch-action": async ({ draftId: _draft, sendKey, ...input }: StartBatchInput) => (sendKey === undefined ? startGenerationBatch(ctx(), input) : startSigningBatch(ctx(), input, sendKey)),
    "read-setup-signers-action": async (input) => readSetupSigners(ctx(), input),
    // Its failure also names the draft envelope it left, as the real action does.
    "send-batch-company-action": async (input: SendBatchCompanyInput) => {
      const stopped = await screen.stop?.(input);
      if (stopped) return { ok: false, error: "ZZ stopped by the test.", fieldErrors: {}, ...stopped };
      return sendBatchCompany(ctx(), input).catch(async (err: unknown) => ({ ...errorToForm(err, "Action failed"), ok: false, ...(await sendFailure(ctx(), input, err)) }));
    },
    "remake-batch-draft-action": async (input) => remakeBatchDraft(ctx(), input),
    "generate-batch-item-action": async (input) => makeDraftOnce(ctx(), input),
  };
  const ask = async (name: string, json: string) => {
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
    code: PAGE_CODE,
    address: "/documents/generate",
    instead: { "render-pdf-pages": DRAW_CODE, "next/link": LINK_CODE },
    action: (name) => "export const " + name.replace(/-([a-z])/g, (_all, letter: string) => letter.toUpperCase()) + " = async (input) => JSON.parse(await window.askServer(" + JSON.stringify(name) + ", JSON.stringify(input)));",
  });
  const open: GenerateScreen["open"] = async (props = {}) => {
    const { templates, companies, presets } = await listGenerationSources(ctx());
    await load();
    const { userId, workspaceId } = ctx();
    const all = { templates, companies, presets, userId, sessionScope: userId + ":" + workspaceId, ...props };
    await page.evaluate((json) => (window as unknown as { openScreen(props: unknown): void }).openScreen(JSON.parse(json)), JSON.stringify(all));
    await page.waitForSelector(".steps-line");
  };
  return Object.assign(screen, { open, asked, waiting: () => asked.length - answered, resume: async (id: string) => open({ resume: await getWizardDraft(ctx(), id) }) });
}

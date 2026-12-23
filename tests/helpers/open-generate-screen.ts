import type { Page } from "puppeteer-core";
import type { GenerateWizardProps } from "@/app/(staff)/documents/generate/_components/GenerateWizard";
import type { StartBatchInput } from "@/app/(staff)/documents/generate/actions/start-generation-batch-action";
import type { Ctx } from "@/lib/ctx/types";
import { errorToForm } from "@/lib/error-to-form";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { pickSetupAnswer } from "@/server/generation/setup/pick-setup-answer";
import { pickSetupPeople } from "@/server/generation/setup/pick-setup-people";
import { loadCompanySummaries } from "@/server/generation/sources/load-company-summaries";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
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

export type GenerateScreen = {
  // Loads the page, or loads it again as a refresh does.
  open: (props?: Partial<GenerateWizardProps>) => Promise<void>;
  // The names of the server actions asked so far, in order.
  asked: string[];
  // The page as Resume opens it.
  resume: (draftId: string) => Promise<void>;
};

// Puts Generate documents on a page made from a string, with the real server functions behind its actions, for the person ctx() names: no server and no network.
export async function openGenerateScreen(page: Page, ctx: () => Ctx): Promise<GenerateScreen> {
  const asked: string[] = [];
  const answers: Record<string, (input: never) => Promise<object>> = {
    "open-setup-documents-action": async (input) => ({ opened: await openSetupDocuments(ctx(), input) }),
    "pick-setup-answer-action": async (input) => ({ values: await pickSetupAnswer(ctx(), input) }),
    "pick-setup-people-action": async (input) => ({ people: await pickSetupPeople(ctx(), input) }),
    "load-company-summaries-action": async (input) => ({ values: await loadCompanySummaries(ctx(), input) }),
    "save-wizard-draft-action": async (input) => ({ id: (await saveWizardDraft(ctx(), input)).id }),
    "start-generation-batch-action": async ({ draftId: _draft, ...input }: StartBatchInput) => startGenerationBatch(ctx(), input),
    "generate-batch-item-action": async (input) => generateBatchItem(ctx(), input),
  };
  await page.exposeFunction("askServer", async (name: string, json: string) => {
    asked.push(name);
    const answer = answers[name];
    if (!answer) return JSON.stringify({ ok: false, error: name + " is not part of this test.", fieldErrors: {} });
    return JSON.stringify(await answer(JSON.parse(json) as never).then((result) => ({ ok: true, ...result }), (err: unknown) => ({ ok: false, ...errorToForm(err, "Action failed") })));
  });
  const load = await showScreenCode(page, {
    code: PAGE_CODE,
    address: "/documents/generate",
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
  return { open, asked, resume: async (id) => open({ resume: await getWizardDraft(ctx(), id) }) };
}

import type { Page } from "puppeteer-core";
import type { Ctx } from "@/lib/ctx/types";
import { confirmSignersAction } from "@/app/(staff)/documents/esigning/new/actions/confirm-signers-action";
import { listSignerEmailCompaniesAction } from "@/app/(staff)/documents/esigning/new/actions/list-signer-email-companies-action";
import { loadDocumentPickers } from "@/app/(staff)/documents/esigning/new/_data/load-document-pickers";
import { loadEnvelopeView } from "@/app/(staff)/documents/esigning/new/_data/load-envelope-view";
import { toWizardState } from "@/app/(staff)/documents/esigning/new/_lib/to-wizard-state";
import { loadSignerSourcesAction } from "@/app/(staff)/documents/esigning/new/actions/load-signer-sources-action";
import { saveFieldsAction } from "@/app/(staff)/documents/esigning/new/actions/save-fields-action";
import { saveSignerContactAction } from "@/app/(staff)/documents/esigning/new/actions/save-signer-contact-action";
import { saveSignersAction } from "@/app/(staff)/documents/esigning/new/actions/save-signers-action";
import { updateSignerContactAction } from "@/app/(staff)/documents/esigning/new/actions/update-signer-contact-action";
import { validateEnvelopeAction } from "@/app/(staff)/documents/esigning/new/actions/validate-envelope-action";
import { joinSamePersonAction } from "@/app/(staff)/_shared/actions/join-same-person-action";
import { loadSamePersonAction } from "@/app/(staff)/_shared/actions/load-same-person-action";
import { undoSamePersonAction } from "@/app/(staff)/_shared/actions/undo-same-person-action";
import { showScreenCode } from "./show-screen-code";

const PAGE_CODE = `
  import "@/styles/index.css";
  import { createRoot } from "react-dom/client";
  import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
  import { ToastProvider } from "@/components/ui/Toast";
  import { NewEnvelopeWizard } from "@/app/(staff)/documents/esigning/new/_components/NewEnvelopeWizard";
  window.openScreen = (props) => createRoot(document.getElementById("app")).render(
    <AppRouterContext.Provider value={{ push() {}, replace() {}, refresh() {}, prefetch() {} }}><ToastProvider><NewEnvelopeWizard {...props} /></ToastProvider></AppRouterContext.Provider>);
`;
const ACTIONS: Record<string, (input: never) => Promise<unknown>> = {
  "confirm-signers-action": confirmSignersAction,
  "list-signer-email-companies-action": listSignerEmailCompaniesAction,
  "load-signer-sources-action": loadSignerSourcesAction,
  "save-fields-action": saveFieldsAction,
  "save-signer-contact-action": saveSignerContactAction,
  "save-signers-action": saveSignersAction,
  "update-signer-contact-action": updateSignerContactAction,
  "validate-envelope-action": validateEnvelopeAction,
  "load-same-person-action": loadSamePersonAction,
  "join-same-person-action": joinSamePersonAction,
  "undo-same-person-action": undoSamePersonAction,
};

// Puts a draft envelope on step 2 of the New envelope screen, with the real server actions behind it (the test says who asks, by its stand-in of requireCtx): no server and no network. The actions it doesn't know are refused.
export async function openEnvelopeScreen(page: Page, ctx: Ctx, envelopeId: string): Promise<void> {
  await page.exposeFunction("askEnvelope", async (name: string, json: string) => JSON.stringify((await ACTIONS[name]?.(JSON.parse(json) as never)) ?? { ok: false, error: name + " is not part of this test.", fieldErrors: {} }));
  const load = await showScreenCode(page, {
    code: PAGE_CODE,
    address: "/documents/esigning/new",
    instead: { "render-pdf-pages": "export const renderPdfPages = async () => 1;", "search-company-options-action": "export const searchCompanyOptionsAction = async () => [];", "search-link-contacts-action": "export const searchLinkContactsAction = async () => [];" },
    action: (name) => "export const " + name.replace(/-([a-z])/g, (_all, letter: string) => letter.toUpperCase()).replace("Sharepoint", "SharePoint") + " = async (input) => JSON.parse(await window.askEnvelope(" + JSON.stringify(name) + ", JSON.stringify(input ?? null)));",
  });
  await load();
  const props = { initial: { ...toWizardState(await loadEnvelopeView(ctx, envelopeId)), step: 2 }, pickers: await loadDocumentPickers(ctx), prefill: null };
  await page.evaluate((json) => (window as unknown as { openScreen(props: unknown): void }).openScreen(JSON.parse(json)), JSON.stringify(props));
  await page.waitForSelector("#wizard-signers");
}

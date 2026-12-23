#!/usr/bin/env node
// Staff walkthrough through the real UI. Usage: CHECK_EMAIL=... CHECK_PASSWORD=... npm run e2e
// Mail must be in outbox mode. Screenshots of failures go to tests/output/e2e/.
import { chromium } from "playwright-core";
import { CHROME } from "./lib/config.mjs";
import { results } from "./lib/results.mjs";
import { runFlow } from "./lib/run-flow.mjs";
import { signIn } from "./lib/sign-in.mjs";
import { f01AddCompany } from "./flows/f01-add-company.mjs";
import { f02AssignService } from "./flows/f02-assign-service.mjs";
import { f03DeadlineListed } from "./flows/f03-deadline-listed.mjs";
import { f04TaskPipeline } from "./flows/f04-task-pipeline.mjs";
import { f05DocumentRequest } from "./flows/f05-document-request.mjs";
import { f06GenerateDocument } from "./flows/f06-generate-document.mjs";
import { f07Esign } from "./flows/f07-esign.mjs";
import { f08VaultInvoice } from "./flows/f08-vault-invoice.mjs";
import { f09LogCommunication } from "./flows/f09-log-communication.mjs";
import { f10HomeCards } from "./flows/f10-home-cards.mjs";
import { f11VaultMerge } from "./flows/f11-vault-merge.mjs";
import { f12OakcloudImport } from "./flows/f12-oakcloud-import.mjs";
import { f13RevealIdNumber } from "./flows/f13-reveal-id-number.mjs";
import { f14EditCompanyKeepsValues } from "./flows/f14-edit-company-keeps-values.mjs";
import { f15TypeDateKeepsValue } from "./flows/f15-type-date-keeps-value.mjs";
import { f16AutomationAiReview } from "./flows/f16-automation-ai-review.mjs";
import { f17AutomationRecords } from "./flows/f17-automation-records.mjs";
import { f18AutomationDocuments } from "./flows/f18-automation-documents.mjs";
import { f19AutomationScore } from "./flows/f19-automation-score.mjs";
import { f20SetupToSigned } from "./flows/f20-setup-to-signed.mjs";
import { checkMailMode } from "./lib/check-mail-mode.mjs";

const automation = process.env.E2E_AUTOMATION === "1";
// E2E_ONLY=01,06,07,20 runs only those flows, in the order below (06, 07 and 20 use the company of 01; 12 also needs E2E_OAKCLOUD_BACKUP).
const only = (process.env.E2E_ONLY || "").split(",").filter(Boolean);
// Every flow in its order. The third value says whether a run of all of them takes it.
const FLOWS = [
  ["01-add-company", f01AddCompany],
  ["02-assign-service", f02AssignService],
  ["03-deadline-listed", f03DeadlineListed],
  ["04-task-pipeline", f04TaskPipeline],
  ["05-document-request", f05DocumentRequest],
  ["06-generate-document", f06GenerateDocument],
  ["07-esign", f07Esign],
  ["20-setup-to-signed", f20SetupToSigned],
  ["08-vault-invoice", f08VaultInvoice],
  ["09-log-communication", f09LogCommunication],
  ["10-home-cards", f10HomeCards],
  ["11-vault-merge", f11VaultMerge],
  ["13-reveal-id-number", f13RevealIdNumber],
  ["14-edit-company-keeps-values", f14EditCompanyKeepsValues],
  ["15-type-date-keeps-value", f15TypeDateKeepsValue],
  // Needs the dev server itself started with its scheduler off (SCHEDULER_ENABLED not "true"): its own automations job would call the real AI.
  // The flow cannot check the server's setting, and runs the job itself with a made-up AI reply, so it runs only with E2E_AUTOMATION=1.
  ["16-automation-ai-review", f16AutomationAiReview, automation],
  ["17-automation-records", f17AutomationRecords, automation],
  ["18-automation-documents", f18AutomationDocuments, automation],
  ["19-automation-score", f19AutomationScore, automation],
  // Needs a real .oakbackup file, so it runs only when E2E_OAKCLOUD_BACKUP names one.
  ["12-oakcloud-import", f12OakcloudImport, Boolean(process.env.E2E_OAKCLOUD_BACKUP)],
];

async function main() {
  await checkMailMode();
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  page.setDefaultTimeout(20000);
  try {
    await signIn(page);
    for (const [name, flow, wanted = true] of FLOWS) {
      if (only.length ? only.includes(name.slice(0, 2)) : wanted) await runFlow(name, page, flow);
    }
  } finally {
    await browser.close();
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log("\n" + (results.length - failed) + " of " + results.length + " flows passed");
  process.exitCode = failed ? 1 : 0;
}

main().catch((err) => {
  console.error(String(err && err.message ? err.message : err));
  process.exitCode = 1;
});

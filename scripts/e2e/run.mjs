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
import { checkMailMode } from "./lib/check-mail-mode.mjs";

async function main() {
  await checkMailMode();
  const browser = await chromium.launch({ executablePath: CHROME });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  page.setDefaultTimeout(20000);
  try {
    await signIn(page);
    // E2E_ONLY=12 runs just the Oakcloud import flow (it also needs E2E_OAKCLOUD_BACKUP).
    if (process.env.E2E_ONLY === "12") {
      await runFlow("12-oakcloud-import", page, f12OakcloudImport);
    } else {
      await runFlow("01-add-company", page, f01AddCompany);
      await runFlow("02-assign-service", page, f02AssignService);
      await runFlow("03-deadline-listed", page, f03DeadlineListed);
      await runFlow("04-task-pipeline", page, f04TaskPipeline);
      await runFlow("05-document-request", page, f05DocumentRequest);
      await runFlow("06-generate-document", page, f06GenerateDocument);
      await runFlow("07-esign", page, f07Esign);
      await runFlow("08-vault-invoice", page, f08VaultInvoice);
      await runFlow("09-log-communication", page, f09LogCommunication);
      await runFlow("10-home-cards", page, f10HomeCards);
      await runFlow("11-vault-merge", page, f11VaultMerge);
      await runFlow("13-reveal-id-number", page, f13RevealIdNumber);
      await runFlow("14-edit-company-keeps-values", page, f14EditCompanyKeepsValues);
      await runFlow("15-type-date-keeps-value", page, f15TypeDateKeepsValue);
      // Needs the dev server itself started with its scheduler off (SCHEDULER_ENABLED not "true"): its own automations job would call the real AI.
      // The flow cannot check the server's setting, and runs the job itself with a made-up AI reply, so it runs only with E2E_AUTOMATION=1.
      if (process.env.E2E_AUTOMATION === "1") await runFlow("16-automation-ai-review", page, f16AutomationAiReview);
      if (process.env.E2E_AUTOMATION === "1") await runFlow("17-automation-records", page, f17AutomationRecords);
      if (process.env.E2E_AUTOMATION === "1") await runFlow("18-automation-documents", page, f18AutomationDocuments);
      if (process.env.E2E_AUTOMATION === "1") await runFlow("19-automation-score", page, f19AutomationScore);
      // Needs a real .oakbackup file, so it runs only when E2E_OAKCLOUD_BACKUP names one.
      if (process.env.E2E_OAKCLOUD_BACKUP) await runFlow("12-oakcloud-import", page, f12OakcloudImport);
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

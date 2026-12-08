import type { Ctx } from "@/lib/ctx/types";
import { FILING_BATCH_SIZE } from "@/lib/sharepoint/sharepoint-constants";
import { loadSharePointConnector } from "../load-sharepoint-connector";
import { claimFilingRows } from "./claim-filing-rows";
import { processClaimedFiling } from "./process-claimed-filing";

// One run for one workspace: files the filings that are due, at most FILING_BATCH_SIZE of them. A filing that fails is recorded and does not stop the
// others. Filings are taken ONE AT A TIME, so a filing waiting its turn is not holding a lease that runs while others are uploaded. While SharePoint is
// switched off or has no site nothing is taken: the filings stay PENDING and go out when it is on again, instead of being sent to a person.
export async function runSharePointFilings(ctx: Ctx): Promise<{ filed: number; failed: number }> {
  let filed = 0;
  let failed = 0;
  // The connector is checked again before every claim: SharePoint may be switched off while a large upload runs, and the rest must stay PENDING.
  for (let taken = 0; taken < FILING_BATCH_SIZE; taken++) {
    if ((await loadSharePointConnector(ctx)) === null) break;
    const [row] = await claimFilingRows(ctx, new Date(), 1);
    if (!row) break;
    if ((await processClaimedFiling(ctx, row)) === "filed") filed++;
    else failed++;
  }
  return { filed, failed };
}

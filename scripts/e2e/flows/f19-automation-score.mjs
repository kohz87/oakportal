import { execFileSync } from "node:child_process";
import { check } from "../lib/check.mjs";
import { clickUntil } from "../lib/click-until.mjs";
import { ROOT, STAMP } from "../lib/config.mjs";
import { dialog } from "../lib/dialog.mjs";
import { go } from "../lib/go.mjs";
import { openDialog } from "../lib/open-dialog.mjs";

const SCORE_STEP = "Hand to Score";
const SCORE_LINK = "Handed to Score. Open the company";

// 19. An automation that hands each new company to Score: create, turn on, add a company, run the job. The run then shows the step done, with its
// link to the company, where the Score job shows. The job helper stands in for Score on this machine, so nothing reaches a real one. The
// automation is archived and the made-up trigger removed at the end, so the flow can run again. It needs a demo with no real "Hand a company to
// Score" trigger: the helper will not replace one.
export async function f19AutomationScore(page) {
  await go(page, "/documents/forms");
  // Any demo form: the helper only reads the workspace from it.
  const formHref = await page.locator('main a[href^="/documents/forms/c"]').first().getAttribute("href");
  const formId = formHref.split("/")[3].split("?")[0];
  const helper = (mode) => execFileSync("npx", ["tsx", "scripts/e2e/lib/run-automations-once.ts", mode, formId], { cwd: ROOT, encoding: "utf8", stdio: "pipe" });

  const companyName = "ZZ UX TEST " + STAMP + " Score Pte. Ltd.";
  let automationUrl = null;
  let failure = null;
  helper("score-prepare");
  try {
    await go(page, "/automations");
    await openDialog(page, page.getByRole("button", { name: "New automation" }));
    await dialog(page).locator('[name="trigger"]').selectOption("COMPANY_CREATED");
    await dialog(page).locator('[name="name"]').fill("ZZ UX TEST score " + STAMP);
    await dialog(page).locator('button[type="submit"]').click();
    await page.waitForURL(/\/automations\/c[a-z0-9]+$/);
    automationUrl = new URL(page.url()).pathname;

    await clickUntil(page.getByRole("button", { name: "+ " + SCORE_STEP }), page.getByRole("button", { name: "Remove " + SCORE_STEP }));
    await page.getByLabel("What to hand to Score", { exact: true }).selectOption("company");
    await page.getByLabel("What Score should do", { exact: true }).fill("ZZ UX TEST check the new company");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.getByRole("button", { name: "Turn on", disabled: false }).waitFor();
    await page.getByRole("button", { name: "Turn on" }).click();
    await page.getByRole("button", { name: "Pause" }).waitFor();

    await go(page, "/companies/new");
    await page.fill('[name="uen"]', "19" + STAMP.slice(-6) + "Z");
    await page.fill('[name="name"]', companyName);
    await page.fill('[data-date-field="incorporationDate"]', "2025-03-15");
    await page.selectOption('[name="fye"]', { label: "31 Dec" });
    await page.fill('[name="addrPostalCode"]', "049712");
    await page.fill('[name="addrBlock"]', "1");
    await page.fill('[name="addrStreetName"]', "Kopi Lane");
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/companies\/c[a-z0-9]+$/, { timeout: 20000 });
    const companyPath = new URL(page.url()).pathname;

    check(helper("run").includes("Made-up Score calls: 1"), "the job called the made-up Score once");

    await go(page, automationUrl + "/runs");
    await page.locator('main a[href^="/automations/runs/"]').first().click();
    await page.waitForURL(/\/automations\/runs\/[a-z0-9]+/);
    await page.locator("main").getByText("Done", { exact: true }).first().waitFor();
    const scoreHref = await page.getByRole("link", { name: SCORE_LINK }).getAttribute("href");
    check(scoreHref === companyPath, "the Score link goes to the new company");
  } catch (err) {
    failure = err;
  } finally {
    // An automation left on would act on later companies, and the made-up trigger must not stay.
    try {
      if (automationUrl) {
        await go(page, automationUrl);
        await clickUntil(page.getByRole("button", { name: "Archive" }), page.getByRole("button", { name: "Yes, archive" }));
        await page.getByRole("button", { name: "Yes, archive" }).click();
        await page.getByText("Archived. It no longer runs.").waitFor();
      }
      helper("score-cleanup");
    } catch (err) {
      console.warn("Could not tidy up after the test automation " + automationUrl + ": " + err.message);
      failure ??= err;
    }
  }
  if (failure) throw failure;
  return "a new company handed to a made-up Score, done and linked on the run";
}

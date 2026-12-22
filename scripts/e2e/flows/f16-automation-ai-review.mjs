import { execFileSync } from "node:child_process";
import { check } from "../lib/check.mjs";
import { clickUntil } from "../lib/click-until.mjs";
import { PUBLIC_BASE, ROOT, STAMP } from "../lib/config.mjs";
import { dialog } from "../lib/dialog.mjs";
import { go } from "../lib/go.mjs";
import { openDialog } from "../lib/open-dialog.mjs";
import { randomNric } from "../lib/random-nric.mjs";

const FORM = "Director details update";

// 16. An automation with an AI review on a demo form: create, turn on, submit the public form, run the job (with a made-up AI reply), read the
// review on the response and resolve it. The automation is archived at the end, so the flow can run again.
export async function f16AutomationAiReview(page) {
  await go(page, "/documents/forms");
  const formHref = await page.locator('main a[href^="/documents/forms/c"]', { hasText: FORM }).first().getAttribute("href");
  const formId = formHref.split("/")[3].split("?")[0];
  const helper = (mode) => execFileSync("npx", ["tsx", "scripts/e2e/lib/run-automations-once.ts", mode, formId], { cwd: ROOT, stdio: "pipe" });
  await go(page, "/documents/forms/" + formId);
  const publicPath = (await page.content()).match(/\/f\/[A-Za-z0-9_-]+/);
  check(publicPath, "the form page shows its public link");

  helper("prepare");
  let automationUrl = null;
  let failure = null;
  try {
    await go(page, "/automations");
    await openDialog(page, page.getByRole("button", { name: "New automation" }));
    await dialog(page).locator('[name="formId"]').selectOption(formId);
    await dialog(page).locator('[name="name"]').fill("ZZ UX TEST review " + STAMP);
    await dialog(page).locator('button[type="submit"]').click();
    await page.waitForURL(/\/automations\/c[a-z0-9]+$/);
    automationUrl = new URL(page.url()).pathname;
    const save = page.getByRole("button", { name: "Save changes" });
    await clickUntil(page.getByRole("button", { name: "+ AI review" }), page.getByRole("button", { name: "Remove AI review" }));
    await save.click();
    const turnOn = page.getByRole("button", { name: "Turn on" });
    await page.getByRole("button", { name: "Turn on", disabled: false }).waitFor();
    await turnOn.click();
    await page.getByRole("button", { name: "Pause" }).waitFor();

    const client = await page.context().browser().newContext();
    try {
      const form = await client.newPage();
      form.setDefaultTimeout(20000);
      await form.goto(PUBLIC_BASE + publicPath[0], { waitUntil: "networkidle" });
      await form.getByLabel("Company UEN").fill("201912345K");
      await form.getByLabel("Director full name").fill("ZZ UX TEST " + STAMP);
      await form.getByLabel("NRIC or passport number").fill(randomNric());
      await form.locator('form input[type="radio"]').first().check({ force: true });
      await form.locator("button[data-advance]").click();
      await form.getByText("Your reference").waitFor();
    } finally {
      await client.close();
    }

    helper("run");

    await go(page, "/documents/forms/" + formId + "?tab=responses");
    await page.locator('main a[href*="/responses/c"]').first().click();
    await page.waitForURL(/\/responses\/c[a-z0-9]+/);
    const main = page.locator("main");
    await main.getByText("E2E made-up finding").waitFor();
    check((await main.innerText()).includes("Runs for this response"), "the run is listed on the response");
    await openDialog(page, page.getByRole("button", { name: "Resolve warning" }));
    await dialog(page).locator('[name="reason"]').fill("E2E: checked by hand.");
    await dialog(page).getByRole("button", { name: "Resolve warning" }).click();
    await main.getByText("Reason: E2E: checked by hand.").waitFor();
  } catch (err) {
    failure = err;
  } finally {
    // Each in its own try: a failure in one must not leave the other undone. An automation left on would refuse the next run of this flow.
    try {
      if (automationUrl) {
        await go(page, automationUrl);
        await clickUntil(page.getByRole("button", { name: "Archive" }), page.getByRole("button", { name: "Yes, archive" }));
        await page.getByRole("button", { name: "Yes, archive" }).click();
        await page.getByText("Archived. It no longer runs.").waitFor();
      }
    } catch (err) {
      console.warn("Could not archive the test automation " + automationUrl + ": " + err.message);
      failure ??= err;
    }
    try {
      helper("cleanup");
    } catch (err) {
      console.warn("Could not switch the made-up AI connector off: " + err.message);
      failure ??= err;
    }
  }
  if (failure) throw failure;
  return "automation turned on, response reviewed and resolved";
}

import { execFileSync } from "node:child_process";
import { check } from "../lib/check.mjs";
import { clickUntil } from "../lib/click-until.mjs";
import { PUBLIC_BASE, ROOT, STAMP } from "../lib/config.mjs";
import { dialog } from "../lib/dialog.mjs";
import { go } from "../lib/go.mjs";
import { openDialog } from "../lib/open-dialog.mjs";
import { randomNric } from "../lib/random-nric.mjs";
import { signFormQuestion } from "../lib/sign-form-question.mjs";

const FORM = "Client onboarding";
// A made-up demo contact: the only one with this email.
const CONTACT = { name: "Kenneth Ang", email: "kenneth@pasirridge.example" };
const STEP = "Update records from the response";

// 17. An automation that updates records from a response, auto-apply off: create, turn on, submit the public form with a demo contact's email,
// run the job, then find the intake item linked to that contact and marked with the automation's name. The automation is archived at the
// end, so the flow can run again.
export async function f17AutomationRecords(page) {
  await go(page, "/documents/forms");
  const formHref = await page.locator('main a[href^="/documents/forms/c"]', { hasText: FORM }).first().getAttribute("href");
  const formId = formHref.split("/")[3].split("?")[0];
  await go(page, "/documents/forms/" + formId);
  const publicPath = (await page.content()).match(/\/f\/[A-Za-z0-9_-]+/);
  check(publicPath, "the form page shows its public link");

  const name = "ZZ UX TEST records " + STAMP;
  let automationUrl = null;
  let failure = null;
  try {
    await go(page, "/automations");
    await openDialog(page, page.getByRole("button", { name: "New automation" }));
    await dialog(page).locator('[name="formId"]').selectOption(formId);
    await dialog(page).locator('[name="name"]').fill(name);
    await dialog(page).locator('button[type="submit"]').click();
    await page.waitForURL(/\/automations\/c[a-z0-9]+$/);
    automationUrl = new URL(page.url()).pathname;
    await clickUntil(page.getByRole("button", { name: "+ " + STEP }), page.getByRole("button", { name: "Remove " + STEP }));
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.getByRole("button", { name: "Turn on", disabled: false }).waitFor();
    await page.getByRole("button", { name: "Turn on" }).click();
    await page.getByRole("button", { name: "Pause" }).waitFor();

    const client = await page.context().browser().newContext();
    try {
      const form = await client.newPage();
      form.setDefaultTimeout(20000);
      await form.goto(PUBLIC_BASE + publicPath[0], { waitUntil: "networkidle" });
      await form.getByLabel("Company name").fill("ZZ UX TEST " + STAMP);
      await form.getByLabel("Full name").first().fill("ZZ UX TEST " + STAMP);
      await form.getByLabel("NRIC, FIN or passport number").fill(randomNric());
      await form.getByLabel("Email").first().fill(CONTACT.email);
      // The second choice is "No".
      await form.locator('form input[type="radio"]').nth(1).check({ force: true });
      await signFormQuestion(form, "ZZ UX TEST " + STAMP);
      await form.locator("button[data-advance]").click();
      await form.getByText("Your reference").waitFor();
    } finally {
      await client.close();
    }

    // The records step calls no AI; the helper replaces every network call all the same.
    execFileSync("npx", ["tsx", "scripts/e2e/lib/run-automations-once.ts", "run", formId], { cwd: ROOT, stdio: "pipe" });

    await go(page, "/documents/intake");
    const row = page.locator("main a.intake-row", { hasText: "From automation " + name });
    await row.first().waitFor();
    await row.first().click();
    const detail = page.locator("main .intake-detail", { hasText: "From automation " + name });
    await detail.waitFor();
    // The name on file shows beside the submitted one only once the item is linked to the contact.
    check((await detail.innerText()).includes(CONTACT.name), "the item is linked to " + CONTACT.name);
  } catch (err) {
    failure = err;
  } finally {
    // An automation left on would link later responses to this form.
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
  }
  if (failure) throw failure;
  return "response linked to " + CONTACT.name + " and marked with the automation's name";
}

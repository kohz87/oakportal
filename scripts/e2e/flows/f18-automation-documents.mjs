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
const TEMPLATE = "Engagement letter";
const PIPELINE = "Client Onboarding";
const DOCUMENT_STEP = "Prepare a document";
const TASK_STEP = "Start a task";
const DRAFT_TEXT = "A draft document was prepared for a person to check";
const TASK_TEXT = "A task was started";

// 18. An automation that prepares a document and starts a task from a demo form: create, turn on, submit the public form, run the job. The
// public response has no company, so the document step waits; a company is chosen on the run page and the job runs again. Then the run links
// a DRAFT document and a task. The automation is archived at the end, so the flow can run again.
export async function f18AutomationDocuments(page) {
  await go(page, "/documents/forms");
  const formHref = await page.locator('main a[href^="/documents/forms/c"]', { hasText: FORM }).first().getAttribute("href");
  const formId = formHref.split("/")[3].split("?")[0];
  await go(page, "/documents/forms/" + formId);
  const publicPath = (await page.content()).match(/\/f\/[A-Za-z0-9_-]+/);
  check(publicPath, "the form page shows its public link");
  // The records step is not used, so the job calls no AI; the helper replaces every network call all the same.
  const runJob = () => execFileSync("npx", ["tsx", "scripts/e2e/lib/run-automations-once.ts", "run", formId], { cwd: ROOT, stdio: "pipe" });

  const taskTitle = "ZZ UX TEST task " + STAMP;
  let automationUrl = null;
  let failure = null;
  try {
    await go(page, "/automations");
    await openDialog(page, page.getByRole("button", { name: "New automation" }));
    await dialog(page).locator('[name="formId"]').selectOption(formId);
    await dialog(page).locator('[name="name"]').fill("ZZ UX TEST documents " + STAMP);
    await dialog(page).locator('button[type="submit"]').click();
    await page.waitForURL(/\/automations\/c[a-z0-9]+$/);
    automationUrl = new URL(page.url()).pathname;

    await clickUntil(page.getByRole("button", { name: "+ " + DOCUMENT_STEP }), page.getByRole("button", { name: "Remove " + DOCUMENT_STEP }));
    await page.getByLabel("Template", { exact: true }).selectOption({ label: TEMPLATE });
    // Every placeholder the template needs is given a fixed text. The demo letter asks for its fee, so the text is a number.
    const sources = page.locator('main select[aria-label$=" source"]');
    for (let index = 0; index < (await sources.count()); index += 1) {
      const label = await sources.nth(index).getAttribute("aria-label");
      await sources.nth(index).selectOption("const");
      await page.getByLabel(label.replace(/ source$/, " fixed text"), { exact: true }).fill("1200");
    }
    await clickUntil(page.getByRole("button", { name: "+ " + TASK_STEP }), page.getByRole("button", { name: "Remove " + TASK_STEP }));
    await page.getByLabel("Pipeline", { exact: true }).selectOption({ label: PIPELINE });
    await page.getByLabel("Task title", { exact: true }).fill(taskTitle);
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
      await form.getByLabel("Email").first().fill("zz-ux-test-" + STAMP + "@example.test");
      // The second choice is "No".
      await form.locator('form input[type="radio"]').nth(1).check({ force: true });
      await signFormQuestion(form, "ZZ UX TEST " + STAMP);
      await form.locator("button[data-advance]").click();
      await form.getByText("Your reference").waitFor();
    } finally {
      await client.close();
    }

    runJob();

    await go(page, automationUrl + "/runs");
    await page.locator('main a[href^="/automations/runs/"]').first().click();
    await page.waitForURL(/\/automations\/runs\/[a-z0-9]+/);
    const runUrl = new URL(page.url()).pathname;
    // A search box: open it and take the first company listed.
    await page.getByRole("combobox", { name: "Company for this step" }).click();
    await page.getByRole("listbox").getByRole("option").first().click();
    await page.getByRole("button", { name: "Choose company" }).click();
    // The history line appears only once the choice is saved.
    await page.getByText("for a step in automation").first().waitFor();

    runJob();

    await go(page, runUrl);
    const draftHref = await page.getByRole("link", { name: DRAFT_TEXT }).getAttribute("href");
    const taskHref = await page.getByRole("link", { name: TASK_TEXT }).getAttribute("href");
    await go(page, draftHref);
    await page.locator("main").getByText("Draft", { exact: true }).first().waitFor();
    await go(page, taskHref);
    await page.locator("main").getByText(taskTitle).first().waitFor();
  } catch (err) {
    failure = err;
  } finally {
    // An automation left on would act on later responses to this form.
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
  return "a draft document and a task made by the automation and linked from the run";
}

import { check } from "../lib/check.mjs";
import { dialog } from "../lib/dialog.mjs";
import { openDialog } from "../lib/open-dialog.mjs";
import { go } from "../lib/go.mjs";
import { state } from "../lib/state.mjs";

// 4. Create a task from the company and move it through its first pipeline stage.
export async function f04TaskPipeline(page) {
  check(state.companyId, "company from step 1");
  const title = "E2E task " + state.stamp;
  await go(page, "/tasks");
  await openDialog(page, page.getByRole("button", { name: "Create task" }));
  await dialog(page).locator('[name="title"]').fill(title);
  await dialog(page).locator('[name="companyId"]').selectOption(state.companyId);
  await dialog(page).locator('[name="pipelineVersionId"]').selectOption({ label: "Client Onboarding" });
  await dialog(page).locator('button[type="submit"]').click();
  await dialog(page).waitFor({ state: "detached", timeout: 20000 });
  await go(page, "/tasks?q=" + encodeURIComponent(title));
  // A task row opens the drawer (/tasks?task=<id>); the stages are worked from there.
  await page.locator('main a[href*="task=c"]').first().click();
  await page.waitForURL(/[?&]task=c[a-z0-9]+/);
  const drawer = page.getByRole("dialog", { name: "Task" });
  await drawer.getByText(title).waitFor();
  check((await drawer.innerText()).includes("1. Company Profile"), "the pipeline stages are listed");
  const ticks = drawer.locator('input[type="checkbox"]');
  for (let i = 0; i < (await ticks.count()); i++) await ticks.nth(i).check();
  await drawer.locator('select[name="recordId"]').selectOption(state.companyId);
  await drawer.getByRole("button", { name: "Complete this stage" }).click();
  await drawer.getByText("Done", { exact: true }).first().waitFor({ timeout: 15000 });
  const text = await drawer.innerText();
  check(/1\. Company Profile\s+Done/.test(text), "stage 1 shows Done");
  check(/2\. Generate Resolution[\s\S]*In progress/.test(text), "stage 2 is in progress");
  return "stage 1 completed, stage 2 in progress";
}

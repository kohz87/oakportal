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
  await openDialog(page, page.getByRole("button", { name: "New task" }));
  await dialog(page).locator('[name="title"]').fill(title);
  await dialog(page).locator('[name="companyId"]').selectOption(state.companyId);
  await dialog(page).locator('[name="pipelineVersionId"]').selectOption({ label: "Client Onboarding" });
  await dialog(page).locator('button[type="submit"]').click();
  await dialog(page).waitFor({ state: "detached", timeout: 20000 });
  await go(page, "/tasks?q=" + encodeURIComponent(title));
  await page.locator('main a[href^="/tasks/c"]').first().click();
  await page.waitForURL(/\/tasks\/c[a-z0-9]+$/);
  await page.getByRole("heading", { level: 1, name: title }).waitFor();
  check((await page.locator("main").innerText()).includes("1. Company Profile"), "the pipeline stages are listed");
  const ticks = page.locator('main input[type="checkbox"]');
  for (let i = 0; i < (await ticks.count()); i++) await ticks.nth(i).check();
  await page.locator('main select[name="recordId"]').selectOption(state.companyId);
  await page.getByRole("button", { name: "Complete this stage" }).click();
  await page.getByText("Outcome recorded").waitFor({ timeout: 15000 });
  const text = await page.locator("main").innerText();
  check(/Company profile · 2 of 2 ticked · Outcome recorded\s+Completed/.test(text), "stage 1 shows Completed");
  check(/2\. Generate Resolution[\s\S]*In progress/.test(text), "stage 2 is in progress");
  return "stage 1 completed, stage 2 in progress";
}

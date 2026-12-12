import { check } from "../lib/check.mjs";
import { pickCompany } from "../lib/pick-company.mjs";
import { dialog } from "../lib/dialog.mjs";
import { openDialog } from "../lib/open-dialog.mjs";
import { go } from "../lib/go.mjs";
import { state } from "../lib/state.mjs";

// 4. Create a task from the company and move it through its first pipeline stage.
export async function f04TaskPipeline(page) {
  check(state.companyId, "company from step 1");
  // The dialog asks for a Title and a Company, then the Pipeline, Owner and Due.
  const title = "Client Onboarding - " + state.companyName;
  await go(page, "/tasks");
  await openDialog(page, page.getByRole("button", { name: "Create task" }));
  // The Owner starts as the signed-in person, not Unassigned.
  check(!(await dialog(page).locator('[name="ownerId"] option:checked').innerText()).includes("Unassigned"), "the owner defaults to the signed-in person");
  await dialog(page).locator('[name="title"]').fill(title);
  await pickCompany(dialog(page), "companyId", state.stamp);
  const pipelineSelect = dialog(page).locator('[name="pipelineVersionId"]');
  await pipelineSelect.selectOption(await pipelineSelect.locator("option", { hasText: /^Client Onboarding · version/ }).first().getAttribute("value"));
  await dialog(page).locator('button[type="submit"]').click();
  await dialog(page).waitFor({ state: "detached", timeout: 20000 });
  await go(page, "/tasks?q=" + encodeURIComponent(title));
  // A task row opens the drawer (/tasks?task=<id>); the stages are worked from there.
  await page.locator('main a[href*="task=c"]').first().click();
  await page.waitForURL(/[?&]task=c[a-z0-9]+/);
  const drawer = page.getByRole("dialog", { name: "Task" });
  await drawer.getByText(state.companyName).first().waitFor();
  check((await drawer.innerText()).includes("1. Company Profile"), "the pipeline stages are listed");
  // Stage 1 produces a company record, so the drawer's button opens the full page, which asks for it.
  await drawer.getByRole("link", { name: "Complete this stage" }).click();
  await page.waitForURL(/\/tasks\/c[a-z0-9]+$/);
  const main = page.locator("main");
  const ticks = main.locator('input[type="checkbox"]');
  for (let i = 0; i < (await ticks.count()); i++) await ticks.nth(i).check();
  await pickCompany(main, "recordId", state.stamp);
  await main.getByRole("button", { name: "Complete this stage" }).click();
  await main.getByText("Done", { exact: true }).first().waitFor({ timeout: 15000 });
  const text = await main.innerText();
  check(/1\. Company Profile\s+Done/.test(text), "stage 1 shows Done");
  check(/2\. Generate Resolution[\s\S]*In progress/.test(text), "stage 2 is in progress");
  return "stage 1 completed, stage 2 in progress";
}

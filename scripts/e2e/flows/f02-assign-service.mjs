import { check } from "../lib/check.mjs";
import { pickCompany } from "../lib/pick-company.mjs";
import { dialog } from "../lib/dialog.mjs";
import { openDialog } from "../lib/open-dialog.mjs";
import { go } from "../lib/go.mjs";
import { state } from "../lib/state.mjs";

// 2. Assign a service to the company.
export async function f02AssignService(page) {
  check(state.companyId, "company from step 1");
  await go(page, "/services");
  await openDialog(page, page.getByRole("button", { name: "Add service" }));
  await pickCompany(dialog(page), "companyId", state.stamp);
  await dialog(page).locator('[name="serviceVariantId"]').selectOption({ index: 0 });
  await dialog(page).locator('[data-date-field="startDate"]').fill("2026-01-01");
  await dialog(page).locator('button[type="submit"]').click();
  await dialog(page).waitFor({ state: "detached", timeout: 20000 });
  await go(page, "/services?q=" + encodeURIComponent(state.stamp));
  const text = await page.locator("main").innerText();
  check(text.includes(state.shortName), "company on the services roster");
  check(/Active/.test(text), "an active service for the company");
  return "service assigned";
}

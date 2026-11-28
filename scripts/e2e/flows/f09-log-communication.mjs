import { check } from "../lib/check.mjs";
import { pickCompany } from "../lib/pick-company.mjs";
import { clickUntil } from "../lib/click-until.mjs";
import { dialog } from "../lib/dialog.mjs";
import { go } from "../lib/go.mjs";
import { openDialog } from "../lib/open-dialog.mjs";
import { state } from "../lib/state.mjs";

// 9. Log a call with the client and see it in the communication list.
export async function f09LogCommunication(page) {
  check(state.companyId, "company from step 1");
  const subject = "E2E call " + state.stamp;
  await go(page, "/communication");
  await clickUntil(page.getByRole("button", { name: "More actions for communication" }), page.getByRole("button", { name: "Log a call or meeting" }));
  await openDialog(page, page.getByRole("button", { name: "Log a call or meeting" }));
  await pickCompany(dialog(page), "companyId", state.stamp);
  await dialog(page).locator('[name="channel"]').selectOption({ label: "Call" });
  await dialog(page).locator('[name="subject"]').fill(subject);
  await dialog(page).locator('[name="body"]').fill("E2E: agreed the filing timetable with the client.");
  await dialog(page).locator('button[type="submit"]').click();
  await dialog(page).waitFor({ state: "detached", timeout: 20000 });
  await go(page, "/communication?company=" + state.companyId);
  const text = await page.locator("main").innerText();
  check(text.includes(subject), "the logged call in the communication list");
  return "call logged";
}

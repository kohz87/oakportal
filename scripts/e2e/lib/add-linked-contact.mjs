import { NAME } from "./config.mjs";
import { go } from "./go.mjs";
import { dialog } from "./dialog.mjs";
import { openDialog } from "./open-dialog.mjs";
import { state } from "./state.mjs";

// Makes a contact with an email and links it to the e2e company (idempotent per run).
export async function addLinkedContact(page) {
  if (state.contactName) return;
  const fullName = NAME + " Contact";
  await go(page, "/contacts/new");
  await page.fill('[name="fullName"]', fullName);
  await page.fill('[name="email"]', "e2e.contact." + state.stamp + "@example.test");
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/contacts\/c[a-z0-9]+$/, { timeout: 20000 });
  await go(page, "/companies/" + state.companyId + "?tab=contacts");
  await openDialog(page, page.locator("main").getByRole("button", { name: "Link contact" }));
  // The dialog lists the first contacts as it opens; wait for that list before searching.
  await dialog(page).getByText("Loading contacts…").waitFor({ state: "detached", timeout: 15000 });
  await dialog(page).locator('[name="search"]').fill(fullName);
  await dialog(page).getByRole("button", { name: "Search", exact: true }).click();
  await dialog(page).locator("label.co-radio", { hasText: fullName }).locator('input[name="contactId"]').check();
  await dialog(page).locator('[name="relationship"]').selectOption("Director");
  await dialog(page).locator('button[type="submit"]').last().click();
  await dialog(page).waitFor({ state: "detached", timeout: 15000 });
  state.contactName = fullName;
}

import { check } from "../lib/check.mjs";
import { checkCopyLink } from "../lib/check-copy-link.mjs";
import { addLinkedContact } from "../lib/add-linked-contact.mjs";
import { dialog } from "../lib/dialog.mjs";
import { openDialog } from "../lib/open-dialog.mjs";
import { go } from "../lib/go.mjs";
import { state } from "../lib/state.mjs";

// 5. Create a document request and open "Preview as client".
export async function f05DocumentRequest(page) {
  check(state.companyId, "company from step 1");
  await addLinkedContact(page);
  await go(page, "/companies/" + state.companyId + "?tab=documents");
  await openDialog(page, page.getByRole("button", { name: "Request from client" }));
  await dialog(page).locator('input[name="contactId"]').check();
  await dialog(page).locator('input[name="item"]').first().check();
  await dialog(page).locator('[data-date-field="dueDate"]').fill("2026-12-31");
  await dialog(page).locator('[name="message"]').fill("E2E: please upload the listed documents.");
  await dialog(page).locator('button[type="submit"]').click();
  await dialog(page).waitFor({ state: "detached", timeout: 20000 });
  await page.getByText("Requests to the client").waitFor();
  const text = await page.locator("main").innerText();
  check(text.includes(state.contactName) && /due 31 Dec 2026/.test(text), "the open request names the contact and due date");
  await checkCopyLink(page);
  await page.getByRole("link", { name: "Preview as client" }).click();
  await page.waitForURL(/\/preview\/request\//);
  const body = await page.locator("body").innerText();
  check(body.includes("Documents for " + state.companyName), "client preview heading");
  check(body.includes("E2E: please upload the listed documents."), "request message in the preview");
  return "request sent and previewed";
}

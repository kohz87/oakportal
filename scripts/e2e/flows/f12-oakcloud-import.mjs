import { basename } from "node:path";
import { check } from "../lib/check.mjs";
import { go } from "../lib/go.mjs";
import { readOakcloudPassword } from "../lib/read-oakcloud-password.mjs";
import { waitForImportStatus } from "../lib/wait-for-import-status.mjs";

// 12. Oakcloud import (runs only when E2E_OAKCLOUD_BACKUP names a .oakbackup file): upload, preview, check the report,
// type IMPORT, wait for Done and check that both workspaces in the backup verified.
export async function f12OakcloudImport(page) {
  const backupPath = process.env.E2E_OAKCLOUD_BACKUP;
  check(Boolean(backupPath), "E2E_OAKCLOUD_BACKUP is set");
  const password = await readOakcloudPassword(backupPath);

  await go(page, "/setup/backup");
  await page.getByRole("link", { name: "Import from Oakcloud" }).click();
  await page.getByRole("heading", { name: "Import from Oakcloud", level: 1 }).waitFor();

  await page.locator('input[type="file"]').setInputFiles(backupPath);
  await page.getByRole("button", { name: "Upload backup" }).click();
  await page.getByText("Uploaded. Preview it below.").waitFor({ timeout: 120000 });
  await waitForImportStatus(page, "Uploaded", 30000);

  await page.getByLabel("Backup password").first().fill(password);
  await page.getByRole("button", { name: "Preview backup" }).click();
  await waitForImportStatus(page, "Previewed", 180000);
  const preview = await page.locator("main").innerText();
  check(!/Verification failed/.test(preview), "the preview shows no failed verification");
  check(/Import now/.test(preview), "the Import now button is shown after the preview");
  check(!/switched off|cannot import/i.test(preview), "the import page is open to this person");

  await page.getByLabel("Backup password").last().fill(password);
  await page.getByLabel("Type IMPORT to confirm").fill("IMPORT");
  await page.getByRole("button", { name: "Import now" }).click();
  await waitForImportStatus(page, "Done", 480000);

  const body = await page.locator("main").innerText();
  check(!/Verification failed/.test(body), "no workspace failed verification");
  const verified = await page.locator("main").getByText("Verified", { exact: true }).count();
  check(verified >= 2, "both fixture workspaces show Verified (saw " + verified + ")");
  check(!body.includes(password), "the password is not shown on the page");
  return "uploaded " + basename(backupPath) + ", previewed, imported, " + verified + " workspaces verified";
}

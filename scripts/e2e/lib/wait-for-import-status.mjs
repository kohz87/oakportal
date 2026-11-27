// Waits until the status pill on the import page shows the label; the page refreshes itself while a run is going.
export async function waitForImportStatus(page, label, timeoutMs) {
  await page.locator("main").getByText(label, { exact: true }).first().waitFor({ timeout: timeoutMs });
}

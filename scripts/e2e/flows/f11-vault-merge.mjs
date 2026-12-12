import { uploadWithoutAi } from "../lib/upload-without-ai.mjs";
import { check } from "../lib/check.mjs";
import { go } from "../lib/go.mjs";
import { makeInvoicePdf } from "../lib/make-invoice-pdf.mjs";
import { state } from "../lib/state.mjs";

// 11. Upload two made-up PDFs with "Merge the files into one document". The merge runs in a worker thread, so this
// proves the worker file is found and starts under the real server (npm start), not only under the tests.
export async function f11VaultMerge(page) {
  const first = await makeInvoicePdf("MRG-A-" + state.stamp.slice(-4), ["Kopi Lane Holdings", "Page one of the merge test"]);
  const second = await makeInvoicePdf("MRG-B-" + state.stamp.slice(-4), ["Kopi Lane Holdings", "Page two of the merge test"]);
  await go(page, "/documents/vault/upload");
  await uploadWithoutAi(page);
  await page.getByLabel("Category").selectOption({ label: "Accounts payable" });
  await page.getByLabel("Merge into one PDF").check();
  await page.locator('input[type="file"]').setInputFiles([
    { name: "E2E-merge-a-" + state.stamp + ".pdf", mimeType: "application/pdf", buffer: first },
    { name: "E2E-merge-b-" + state.stamp + ".pdf", mimeType: "application/pdf", buffer: second },
  ]);
  // With no client picked the files wait; the hint says so, and Start upload files them without one.
  await page.getByText("Pick the client first, or press Start upload").waitFor();
  await page.getByRole("button", { name: "Start upload" }).click();
  const open = page.getByRole("link", { name: "Open in the vault" }).first();
  await open.waitFor({ timeout: 60000 });
  const body = await page.locator("main").innerText();
  check(!/could not be merged|Could not merge/i.test(body), "the two PDFs merged (the merge worker refused)");
  await open.click();
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  const head = await page.locator("main").innerText();
  check(!/\bFailed\b/.test(head), "the merged PDF is read (it showed Failed)");
  return "two PDFs merged into one vault document";
}

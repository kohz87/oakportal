import { uploadWithoutAi } from "../lib/upload-without-ai.mjs";
import { check } from "../lib/check.mjs";
import { go } from "../lib/go.mjs";
import { pickCompany } from "../lib/pick-company.mjs";
import { makeInvoicePdf } from "../lib/make-invoice-pdf.mjs";
import { state } from "../lib/state.mjs";

// 8. Upload a made-up invoice without AI, type the financial details and approve them.
export async function f08VaultInvoice(page) {
  const fileName = "E2E-invoice-" + state.stamp + ".pdf";
  const bytes = await makeInvoicePdf("INV-E2E-" + state.stamp.slice(-4), ["E2E Harbourline Logistics Pte. Ltd.", "Total S$1,090.00"]);
  await go(page, "/documents/vault/upload");
  await uploadWithoutAi(page);
  await page.getByLabel("Category").selectOption({ label: "Accounts payable" });
  if (state.companyName) await pickCompany(page.locator("main"), "companyId", state.stamp, state.companyName);
  await page.locator('input[type="file"]').setInputFiles({ name: fileName, mimeType: "application/pdf", buffer: bytes });
  // With a client picked the file is sent as soon as it is picked; without one it waits for Start upload.
  if (!state.companyName) await page.getByRole("button", { name: "Start upload" }).click();
  const open = page.getByRole("link", { name: "Open in the vault" });
  await open.waitFor({ timeout: 40000 });
  await open.click();
  await page.getByRole("heading", { level: 1, name: fileName }).waitFor();
  const head = await page.locator("main").innerText();
  check(!/\bFailed\b/.test(head), "the uploaded PDF is read (it showed Failed)");
  // The Extracted tab has a Vendor and a Document date of its own; the financial card has the full form.
  const financial = page.locator("#financial");
  await financial.getByRole("textbox", { name: "Vendor", exact: true }).fill("E2E Harbourline Logistics Pte. Ltd.");
  await financial.getByRole("textbox", { name: "Document number" }).fill("INV-E2E-" + state.stamp.slice(-4));
  await financial.getByRole("combobox", { name: "Document date" }).fill("2026-11-20");
  await financial.getByRole("textbox", { name: "Subtotal" }).fill("1000.00");
  await financial.getByRole("textbox", { name: "Tax", exact: true }).fill("90.00");
  await financial.getByRole("textbox", { name: "Total", exact: true }).fill("1,090.00");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByText("In review").first().waitFor({ timeout: 20000 }).catch(() => {});
  const approve = page.getByRole("button", { name: "Approve" });
  await approve.waitFor({ state: "visible" });
  await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => b.textContent === "Approve" && !b.disabled));
  await approve.click();
  await page.getByText("Approved by").waitFor({ timeout: 20000 });
  await page.reload({ waitUntil: "networkidle" });
  const text = await page.locator("main").innerText();
  check(/Total\s+S\$1,090\.00/.test(text), "the approved total S$1,090.00");
  check(/Approved by/.test(text), "Approved by is shown after a reload");
  // Regression: the viewer once drew a blank page (a missing file, or a pdf.js worker that did not match its API).
  await page.locator(".vpage canvas").first().waitFor({ timeout: 30000 });
  check(!/cannot be shown here/i.test(await page.locator("main").innerText()), "the PDF preview is drawn");
  return fileName + " approved at S$1,090.00";
}

import { check } from "../lib/check.mjs";
import { go } from "../lib/go.mjs";
import { state } from "../lib/state.mjs";

// 6. Generate a document from a template, edit its content and finalise it.
export async function f06GenerateDocument(page) {
  check(state.companyId, "company from step 1");
  await go(page, "/documents/generate");
  await page.getByPlaceholder("Search templates by name").fill("resolution");
  await page.getByRole("button", { name: "Add" }).first().click();
  await page.getByRole("button", { name: "Next: shared setup" }).click();
  await page.getByPlaceholder("Search by name or UEN").fill(state.stamp);
  await page.locator('main input[type="checkbox"]:visible').first().check();
  await page.getByRole("button", { name: "Next: configure" }).click();
  await page.getByRole("button", { name: "Next: review" }).click();
  await page.getByRole("button", { name: /Generate 1 draft/ }).click();
  await page.getByText("1 generated").waitFor({ timeout: 30000 });
  await go(page, "/documents/generated?q=" + encodeURIComponent(state.stamp));
  const link = page.locator('main a[href^="/documents/generated/c"]').first();
  state.generatedPath = await link.getAttribute("href");
  check(state.generatedPath, "the generated draft in the list");
  await go(page, state.generatedPath + "/edit");
  const editor = page.locator('[contenteditable="true"]').first();
  await editor.click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type(" E2E edit line: reviewed by staff.");
  await page.getByRole("button", { name: "Save" }).click();
  // The toast, not the "All changes saved." line under the editor, which is there before anything is saved.
  await page.getByText("Document saved. The PDF was printed again.").waitFor({ timeout: 20000 });
  await go(page, state.generatedPath);
  await page.getByRole("button", { name: "Finalize" }).click();
  await page.getByRole("button", { name: "Finalize" }).waitFor({ state: "detached", timeout: 30000 });
  await go(page, state.generatedPath);
  const text = await page.locator("main").innerText();
  check(/Finalized/.test(text), "the document shows as finalised");
  // Regression: the preview once drew nothing (a missing file, or a pdf.js worker that did not match its API).
  await page.locator('[aria-label="Document pages"] canvas').first().waitFor({ timeout: 30000 });
  check(!/preview could not be drawn/i.test(await page.locator("main").innerText()), "the PDF preview is drawn");
  await page.getByRole("button", { name: "More actions" }).click();
  check((await page.getByRole("link", { name: "Open the vault copy" }).count()) > 0, "the vault copy is filed");
  return "draft edited and finalised";
}

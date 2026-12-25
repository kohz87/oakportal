import { check } from "../lib/check.mjs";
import { go } from "../lib/go.mjs";
import { state } from "../lib/state.mjs";

// 6. Generate a document as a draft, edit the draft and finalise it.
export async function f06GenerateDocument(page) {
  check(state.companyId, "company from step 1");
  await go(page, "/documents/generate");
  await page.getByPlaceholder("Search templates by name").fill("resolution");
  await page.getByRole("button", { name: /^Add / }).first().click();
  await page.getByRole("button", { name: "Next: companies" }).click();
  await page.getByPlaceholder("Search by name or UEN").fill(state.stamp);
  await page.getByRole("button", { name: /^Add / }).first().click();
  await page.getByRole("button", { name: "Next: fill in and edit" }).click();
  // The page as it will be, beside its questions: a value of the record changes in both, and goes back.
  const paper = page.locator(".tpl-paper .ProseMirror");
  await paper.waitFor({ timeout: 30000 });
  const record = page.locator(".live-details");
  if (!(await record.getAttribute("open").catch(() => null))) await record.locator("summary").click();
  const box = record.locator("[data-live-key] :is(input,textarea):visible").first();
  const before = await box.inputValue();
  await box.fill("E2E another value");
  check((await paper.innerText()).includes("E2E another value"), "the page follows the box");
  await record.getByRole("button", { name: /Use the record’s/ }).first().click();
  check((await box.inputValue()) === before, "the record's value is back");
  // Wording typed here is in the draft that is made.
  // In the first paragraph, clicked at its left edge and not on a field: a resolution ends in signature blocks, where nothing can be typed.
  await paper.locator("p").first().click({ position: { x: 2, y: 5 } });
  await page.keyboard.press("End");
  await page.keyboard.type(" E2E own wording.");
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await page.getByText("1 generated").waitFor({ timeout: 30000 });
  check(await page.getByRole("button", { name: "Create envelope in e-signing" }).count(), "the way on to e-signing is offered");
  await go(page, "/documents/generated?q=" + encodeURIComponent(state.stamp));
  const link = page.locator('main a[href^="/documents/generated/c"]').first();
  state.generatedPath = await link.getAttribute("href");
  check(state.generatedPath, "the generated draft in the list");
  await go(page, state.generatedPath + "/edit");
  const editor = page.locator('[contenteditable="true"]').first();
  check((await editor.innerText()).includes("E2E own wording."), "the draft is what was on the screen");
  await editor.locator("p").first().click({ position: { x: 2, y: 5 } });
  await page.keyboard.press("End");
  await page.keyboard.type(" E2E edit line: reviewed by staff.");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByText(/^Saved as version \d+\.$/).waitFor({ timeout: 20000 });
  await go(page, state.generatedPath);
  await page.getByRole("button", { name: "Finalise" }).click();
  await page.getByRole("button", { name: "Finalise" }).waitFor({ state: "detached", timeout: 30000 });
  await go(page, state.generatedPath);
  const text = await page.locator("main").innerText();
  check(/Finalised/.test(text), "the document shows as finalised");
  // Regression: the preview once drew nothing (a missing file, or a pdf.js worker that did not match its API).
  await page.locator('[aria-label="Document pages"] canvas').first().waitFor({ timeout: 30000 });
  check(!/preview could not be drawn/i.test(await page.locator("main").innerText()), "the PDF preview is drawn");
  await page.getByRole("button", { name: "More actions" }).click();
  check((await page.getByRole("link", { name: "Open the vault copy" }).count()) > 0, "the vault copy is filed");
  return "draft edited and finalised";
}

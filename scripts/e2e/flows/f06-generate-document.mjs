import { check } from "../lib/check.mjs";
import { go } from "../lib/go.mjs";
import { state } from "../lib/state.mjs";

// 6. Generate a document: left at the companies and gone on with from the list, made as a draft, edited where the draft opens, and finalised there.
export async function f06GenerateDocument(page) {
  check(state.companyId, "company from step 1");
  await go(page, "/documents/generate");
  await page.getByPlaceholder("Search templates by name").fill("resolution");
  await page.getByRole("button", { name: /^Add / }).first().click();
  await page.getByRole("button", { name: "Next: companies" }).click();
  await page.getByPlaceholder("Search by name or UEN").fill(state.stamp);
  await page.getByRole("button", { name: /^Add / }).first().click();
  // Left here: it is one draft of the list, at its step. Generate documents itself starts empty, and the row goes on where it was.
  await page.waitForURL(/\?draft=c[a-z0-9]+$/, { timeout: 20000 });
  const draft = new URL(page.url()).searchParams.get("draft");
  // By a link of the app, at once after the last change: the list has it all the same.
  await page.getByRole("link", { name: "Document generation" }).first().click();
  const left = page.locator("tr", { has: page.locator('a[href="/documents/generate?draft=' + draft + '"]') }).filter({ hasText: state.stamp });
  await left.waitFor({ timeout: 20000 });
  check((await left.count()) === 1 && /Not generated yet, step 2 of 3/.test(await left.innerText()), "what was left is one draft of the list, at step 2");
  await page.getByRole("link", { name: "Generate documents" }).first().click();
  await page.getByPlaceholder("Search templates by name").waitFor();
  check((await page.locator(".selected-list li").count()) === 0, "Generate documents starts with nothing chosen");
  const list = "/documents/generated?q=" + encodeURIComponent(state.stamp);
  await go(page, list);
  await left.locator("a").first().click();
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
  await go(page, list);
  check((await page.locator('a[href*="?draft=' + draft + '"]').count()) === 0, "the batch is no draft beside what was made of it");
  const href = await page.locator('main a[href^="/documents/generate?document="]').first().getAttribute("href");
  const id = new URL(href, page.url()).searchParams.get("document");
  state.generatedPath = "/documents/generated/" + id;
  // The draft's own address leads to the last step, like its row.
  await go(page, state.generatedPath + "/edit");
  check(page.url().endsWith(href), "a draft opens in the workflow");
  const editor = page.locator('[contenteditable="true"]').first();
  check((await editor.innerText()).includes("E2E own wording."), "the draft is what was on the screen");
  await editor.locator("p").first().click({ position: { x: 2, y: 5 } });
  await page.keyboard.press("End");
  await page.keyboard.type(" E2E edit line: reviewed by staff.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByText(/^Saved as version \d+\.$/).waitFor({ timeout: 20000 });
  await page.getByRole("button", { name: "Finalise", exact: true }).click();
  await page.getByText("This document is finalised").waitFor({ timeout: 30000 });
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

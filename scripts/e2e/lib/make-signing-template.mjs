import { check } from "./check.mjs";
import { clickUntil } from "./click-until.mjs";
import { go } from "./go.mjs";

// Makes a template of its own in Setup, with one paragraph. signed: with a signature block for each director too. Returns its address.
export async function makeSigningTemplate(page, { name, text, signed }) {
  await go(page, "/setup/templates");
  await clickUntil(page.getByRole("button", { name: "New template" }), page.getByRole("dialog").getByLabel("Name"));
  await page.getByRole("dialog").getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Create template" }).click();
  await page.waitForURL(/\/setup\/templates\/c[a-z0-9]+$/, { timeout: 20000 });
  const editor = page.locator('.ProseMirror[contenteditable="true"]').first();
  await editor.click();
  await page.keyboard.type(text);
  if (signed) {
    const repeats = page.getByLabel("Print it");
    await clickUntil(page.getByRole("button", { name: "Add section" }), repeats);
    await repeats.selectOption({ label: "For each director" });
    await page.getByRole("button", { name: "Insert section" }).click();
    await page.getByRole("menuitem", { name: "Signature block" }).click();
    check((await editor.innerText()).includes("Director"), "a signature block for each director");
  }
  await page.getByRole("button", { name: "Save template" }).click();
  await page.getByText(/^Saved/).first().waitFor({ timeout: 20000 });
  return new URL(page.url()).pathname;
}

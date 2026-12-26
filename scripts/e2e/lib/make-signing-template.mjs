import { check } from "./check.mjs";
import { clickUntil } from "./click-until.mjs";
import { go } from "./go.mjs";

// Makes a template of its own in Setup, with one section. signed: with a second one too, a signature block for each director. Returns its address.
export async function makeSigningTemplate(page, { name, text, signed }) {
  const dialog = page.getByRole("dialog");
  const add = async (title, wording) => {
    await clickUntil(page.getByRole("button", { name: "Add section", exact: true }).last(), dialog);
    // With an empty library the dialog opens at Write your own.
    await dialog.getByRole("tab", { name: "Write your own" }).click();
    await dialog.getByLabel("Name").fill(title);
    await dialog.getByLabel("Wording").fill(wording);
    await dialog.getByRole("button", { name: "Add section", exact: true }).click();
    await dialog.waitFor({ state: "detached" });
  };
  await go(page, "/setup/templates");
  await clickUntil(page.getByRole("button", { name: "New template" }), dialog.getByLabel("Name"));
  await dialog.getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Create template" }).click();
  await page.waitForURL(/\/setup\/templates\/c[a-z0-9]+$/, { timeout: 20000 });
  await add("Text", text);
  if (signed) {
    await add("Signatures", "Signed by");
    await clickUntil(page.getByRole("button", { name: "More for Signatures" }), page.getByRole("button", { name: "Settings", exact: true }));
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await dialog.getByRole("button", { name: "More", exact: true }).click();
    await dialog.getByLabel("Print it").selectOption({ label: "For each director" });
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    const paper = page.locator('.ProseMirror[contenteditable="true"]').first();
    await paper.getByText("Signed by").click();
    await page.getByRole("toolbar", { name: "Formatting" }).getByRole("button", { name: "More", exact: true }).click();
    await page.getByRole("button", { name: "Insert", exact: true }).click();
    await page.getByRole("menuitem", { name: "Signature block" }).click();
    check((await paper.innerText()).includes("Director"), "a signature block for each director");
  }
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByText(/^Version \d+ is published\./).first().waitFor({ timeout: 20000 });
  return new URL(page.url()).pathname;
}

import { check } from "./check.mjs";

// Opens a signing link in a fresh browser session (no staff cookie) and signs with a typed name: agrees, fills every required
// field the header's button leads to, then finishes.
export async function signAsClient(browser, link, signerName) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    await page.goto(link, { waitUntil: "networkidle" });
    const agree = page.getByLabel("I agree");
    if (await agree.count()) {
      const proceed = page.getByRole("button", { name: "Continue", exact: true });
      await agree.check();
      await proceed.click();
      await page.waitForLoadState("networkidle");
    }
    const primary = page.locator(".sgn-head .btn.p");
    const current = page.locator('.sgn-box[aria-current="step"]:visible');
    const dialog = page.getByRole("dialog");
    await primary.waitFor();
    for (let step = 0; step < 40 && (await primary.innerText()) !== "Finish signing"; step++) {
      await primary.click();
      // Nothing is current when the click came before hydration; the next round clicks again.
      if (!(await current.waitFor({ timeout: 3000 }).then(() => true, () => false))) continue;
      const type = await current.getAttribute("data-type");
      // Held by id: which box is current can change under the locator.
      const id = await current.getAttribute("id");
      await current.click();
      if (type === "SIGNATURE" || type === "INITIALS") {
        // The first box of a kind opens the dialog; later ones take the current picture at once.
        const got = await Promise.any([
          dialog.waitFor().then(() => "dialog"),
          page.locator(`#${id}[data-state="filled"]`).waitFor().then(() => "filled"),
        ]);
        if (got === "filled") continue;
        const signature = type === "SIGNATURE";
        await dialog.getByRole("tab", { name: "Type", exact: true }).click();
        await dialog.getByLabel(signature ? "Type your full name" : "Type your initials").fill(signature ? signerName : "ES");
        await dialog.getByRole("button", { name: signature ? "Use this signature" : "Use these initials" }).click();
      } else if (type !== "CHECKBOX") {
        const input = dialog.getByRole("textbox");
        if (!(await input.inputValue())) await input.fill(signerName);
        await dialog.getByRole("button", { name: "Save", exact: true }).click();
      }
    }
    await page.getByRole("button", { name: "Finish signing", exact: true }).click();
    await page.getByText("Everyone has signed").waitFor({ timeout: 30000 });
    // The files are built after the last signature; the page looks again by itself until they are there.
    await page.getByRole("link", { name: /\(signed\)\.pdf$/ }).first().waitFor({ timeout: 30000 });
    const href = await page.getByRole("link", { name: "Check the certificate" }).getAttribute("href");
    check(/^\/verify\//.test(href || ""), "a certificate check link after signing");
  } finally {
    await context.close();
  }
}

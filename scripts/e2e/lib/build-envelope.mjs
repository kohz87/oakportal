import { check } from "./check.mjs";
import { clickUntil } from "./click-until.mjs";
import { go } from "./go.mjs";
import { state } from "./state.mjs";

// Walks the New envelope wizard from a finalised generated document to the review step, with one signer,
// delivery by email (named "Links you send yourself" here, as email is not set up) and a plain signing link (no one-time code).
export async function buildEnvelope(page, signerName, signerEmail) {
  await go(page, state.generatedPath);
  const href = await page.getByRole("link", { name: "Send for e-signing" }).getAttribute("href");
  check(href, "a Send for e-signing link on the finalised document");
  await go(page, href);
  await page.getByText("1 document", { exact: true }).waitFor({ timeout: 30000 });
  await clickUntil(page.getByRole("button", { name: "Next: signers" }), page.getByText("Someone else"));
  await page.getByLabel("Name", { exact: true }).fill(signerName);
  await page.locator('input[placeholder="name@client.example"]').fill(signerEmail);
  await page.getByRole("button", { name: "Add signer" }).click();
  await page.getByText("1 added").waitFor({ timeout: 20000 });
  // The signature is placed by hand (Enter on the page, Signature being armed), not with Auto-place: that uses the workspace's
  // AI connector when one is set up, and a test run must not send anything to it.
  const documentPage = page.locator("#wizard-page");
  await clickUntil(page.getByRole("button", { name: "Next: place fields" }), documentPage);
  await documentPage.press("Enter");
  await page.getByText("1 field", { exact: true }).first().waitFor({ timeout: 20000 });
  const email = page.getByRole("tab", { name: "Links you send yourself" });
  await clickUntil(page.getByRole("button", { name: "Next: delivery and rules" }), email);
  await email.click();
  await page.locator("select").filter({ hasText: "Signing link only" }).selectOption({ label: "Signing link only" });
  const send = page.getByRole("button", { name: "Get the links to send yourself" });
  await clickUntil(page.getByRole("button", { name: /^Next: review/ }), send);
  return send;
}

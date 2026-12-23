import { buildEnvelope } from "../lib/build-envelope.mjs";
import { check } from "../lib/check.mjs";
import { checkNothingWider } from "../lib/check-nothing-wider.mjs";
import { go } from "../lib/go.mjs";
import { readOutboxLink } from "../lib/read-outbox-link.mjs";
import { signAsClient } from "../lib/sign-as-client.mjs";
import { signingOrigin } from "../lib/signing-origin.mjs";
import { state } from "../lib/state.mjs";

// 7. Send the finalised document for e-signing, sign from the outbox link, look the signature up by its ID, and find the signed copy in the vault.
export async function f07Esign(page) {
  check(state.generatedPath, "finalised document from step 6");
  const signerName = "E2E Signer Mei Lin";
  const signerEmail = "e2e.signer." + state.stamp + "@example.test";
  const send = await buildEnvelope(page, signerName, signerEmail);
  await send.click();
  await page.waitForURL(/\/documents\/esigning\/c[a-z0-9]+(\?.*)?$/, { timeout: 30000 });
  state.envelopePath = new URL(page.url()).pathname;
  // The address changes before the page has loaded ("Loading the envelope…").
  await page.locator("main").getByText(/^Sent \d/).first().waitFor({ timeout: 30000 });
  await checkNothingWider(page, "the envelope, sent");
  const outboxLink = new URL(await readOutboxLink(signerEmail));
  const origin = await signingOrigin();
  await signAsClient(page.context().browser(), origin + outboxLink.pathname, signerName);
  let text = "";
  for (let attempt = 0; attempt < 15 && !/Files ready/.test(text); attempt++) {
    if (attempt) await page.waitForTimeout(2000);
    await go(page, state.envelopePath);
    text = await page.locator("main").innerText();
  }
  check(/Completed/.test(text), "the envelope shows Completed");
  // The ID of the signature stands at its signer, and the public check page finds it.
  const signatureId = text.match(/SIG-[A-Z0-9]{4}-[A-Z0-9]{4}/)?.[0];
  check(signatureId, "the signature's ID on the envelope page");
  await checkNothingWider(page, "the envelope, completed");
  await page.goto(origin + "/verify/" + signatureId, { waitUntil: "networkidle" });
  const found = await page.locator("body").innerText();
  check(found.includes("This signature is genuine") && found.includes(signatureId), "the check page finds the signature");
  await go(page, state.envelopePath);
  // The certificate is the tab that is open; the signed copy has the first one, under its own file name.
  await page.getByRole("tab", { name: /\(signed\)\.pdf, Signed$/ }).first().click();
  await page.getByRole("link", { name: /^Download .*\(signed\)\.pdf$/ }).waitFor();
  await go(page, "/documents/vault?q=" + encodeURIComponent(state.stamp));
  const names = await page.locator('main a[href^="/documents/vault/c"]').allInnerTexts();
  check(names.some((name) => name.includes("(signed)")), "the signed copy in the vault");
  return "signed via " + origin + ", signed copy filed";
}

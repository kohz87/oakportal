import { check } from "../lib/check.mjs";
import { checkNothingWider } from "../lib/check-nothing-wider.mjs";
import { clickUntil } from "../lib/click-until.mjs";
import { NAME } from "../lib/config.mjs";
import { go } from "../lib/go.mjs";
import { makeSigningTemplate } from "../lib/make-signing-template.mjs";
import { pdfText } from "../lib/pdf-text.mjs";
import { readOutboxLink } from "../lib/read-outbox-link.mjs";
import { signAsClient } from "../lib/sign-as-client.mjs";
import { signingOrigin } from "../lib/signing-origin.mjs";
import { state } from "../lib/state.mjs";

// 20. The whole way of a batch: choose two documents and the company, answer a date with "Today", change the wording, generate, create the envelope, send it in e-signing, sign as the customer, and find the
// certificate and the signature's ID on the envelope, in the PDF and on the check page. It makes two templates of its own and turns them off at the end.
export async function f20SetupToSigned(page) {
  check(state.companyId, "company from step 1");
  const paper = NAME + " Resolution";
  const letter = NAME + " Letter";
  const made = [];
  try {
    made.push(await makeSigningTemplate(page, { name: paper, text: "The directors of {{company.name}} met on {{meeting.date}} and approved the accounts.", signed: true }));
    made.push(await makeSigningTemplate(page, { name: letter, text: "To {{company.name}}: please read the enclosed resolution and sign it.", signed: false }));

    await go(page, "/documents/generate");
    for (const name of [paper, letter]) {
      await page.getByPlaceholder("Search templates by name").fill(name);
      await page.getByRole("button", { name: "Add " + name, exact: true }).click();
    }
    check((await page.locator(".selected-list li").allInnerTexts()).map((one) => one.split("\n")[0].trim()).join() === [paper, letter].join(), "both are under Selected, in order");
    await page.getByRole("button", { name: "Next: companies" }).click();
    await page.getByPlaceholder("Search by name or UEN").fill(state.stamp);
    await page.getByRole("button", { name: /^Add / }).first().click();
    await page.getByRole("button", { name: "Next: fill in and edit" }).click();
    const text = page.locator(".tpl-paper .ProseMirror");
    await text.waitFor({ timeout: 30000 });
    const tab = page.getByRole("tab", { name: new RegExp("^" + paper) });
    check(/1 to fill in/.test(await tab.getAttribute("aria-label")), "the date is still to fill in");
    await clickUntil(page.getByRole("button", { name: /^Today/ }).first(), page.getByRole("tab", { name: paper + ", Complete" }));
    // Wording of this document alone, typed in its page.
    await text.locator("p", { hasText: "approved the accounts" }).click();
    await page.keyboard.press("End");
    await page.keyboard.type(" E2E own wording.");
    check((await text.innerText()).includes("E2E own wording."), "the wording is on the page");

    // The letter was never on the screen: that is said before, and after.
    await page.getByText(/\b1 not opened/).filter({ visible: true }).first().waitFor();
    await page.getByRole("button", { name: "Generate", exact: true }).click();
    await page.getByText("2 generated").waitFor({ timeout: 60000 });
    await page.getByRole("button", { name: "Create envelope in e-signing" }).click();
    // One company: straight to its envelope. Nothing is missing (without email set up no address is asked for), so it opens at the review; the address is added at the signers for the outbox.
    await page.waitForURL(/\/documents\/esigning\/new\?envelope=.*check=1/, { timeout: 60000 });
    const signerEmail = "e2e.director." + state.stamp + "@example.test";
    await page.getByRole("button", { name: "Get the links to send yourself" }).waitFor({ timeout: 30000 });
    await page.getByRole("button", { name: /Signers$/ }).first().click();
    await clickUntil(page.getByRole("button", { name: "Edit " + state.officerName }), page.getByLabel("Email", { exact: true }));
    await page.getByLabel("Email", { exact: true }).fill(signerEmail);
    await page.getByLabel("Email", { exact: true }).press("Enter");
    await page.getByText(signerEmail).first().waitFor({ timeout: 20000 });
    // The box is on the signature block already.
    await page.getByRole("button", { name: "Next: place fields" }).click();
    await clickUntil(page.getByRole("button", { name: "Next: delivery and rules" }), page.getByRole("tab", { name: "Links you send yourself" }));
    await page.getByRole("tab", { name: "Links you send yourself" }).click();
    await page.locator("select").filter({ hasText: "Signing link only" }).selectOption({ label: "Signing link only" });
    const send = page.getByRole("button", { name: "Get the links to send yourself" });
    await clickUntil(page.getByRole("button", { name: /^Next: review/ }), send);
    await send.click();
    await page.waitForURL(/\/documents\/esigning\/e[a-z0-9]+(\?.*)?$/, { timeout: 60000 });
    const envelope = new URL(page.url()).pathname;
    await page.getByRole("tab", { name: new RegExp("^" + paper + ".*, 0 of 1 signed$") }).waitFor({ timeout: 30000 });
    await page.getByRole("tab", { name: new RegExp("^" + letter + ".*, To read$") }).waitFor();
    await page.locator('[aria-label="Document pages"] canvas').first().waitFor({ timeout: 30000 });
    await checkNothingWider(page, "the envelope, sent");

    const origin = await signingOrigin();
    await signAsClient(page.context().browser(), origin + new URL(await readOutboxLink(signerEmail)).pathname, state.officerName);
    let shown = "";
    for (let attempt = 0; attempt < 15 && !/Files ready/.test(shown); attempt++) {
      if (attempt) await page.waitForTimeout(2000);
      await go(page, envelope);
      shown = await page.locator("main").innerText();
    }
    const signatureId = shown.match(/SIG-[A-Z0-9]{4}-[A-Z0-9]{4}/)?.[0];
    check(signatureId, "the signature's ID on the envelope page");
    check((await page.getByRole("tab").last().getAttribute("aria-label")) === "Certificate, Completed", "the certificate is the last tab");
    await page.locator('[aria-label="Document pages"] canvas').first().waitFor({ timeout: 30000 });
    await page.getByRole("tab", { name: new RegExp("^" + paper + ".*, Signed$") }).click();
    const href = await page.getByRole("link", { name: /^Download .*\(signed\)\.pdf$/ }).getAttribute("href");
    const words = await pdfText(page, new URL(href, page.url()).href);
    for (const part of ["E2E own wording.", signatureId]) check(words.includes(part), "the signed PDF holds: " + part);

    await page.goto(origin + "/verify/" + signatureId, { waitUntil: "networkidle" });
    const found = await page.locator("body").innerText();
    check(found.includes("This signature is genuine") && found.includes(signatureId), "the check page finds the signature");
    return "sent, signed and checked: " + signatureId;
  } finally {
    // In a tab of its own, so the picture of a failure shows where the flow stopped.
    const tidy = await page.context().newPage();
    for (const template of made) {
      await go(tidy, template);
      await clickUntil(tidy.getByRole("button", { name: /^More actions/ }), tidy.getByRole("button", { name: "Turn off" }));
      await tidy.getByRole("button", { name: "Turn off" }).click();
      await tidy.getByRole("dialog").getByRole("button", { name: "Turn off" }).click();
      await tidy.getByRole("dialog").waitFor({ state: "detached" });
    }
    await tidy.close();
  }
}

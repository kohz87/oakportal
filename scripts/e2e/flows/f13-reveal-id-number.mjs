import { check } from "../lib/check.mjs";
import { go } from "../lib/go.mjs";
import { NAME } from "../lib/config.mjs";
import { state } from "../lib/state.mjs";
import { randomNric } from "../lib/random-nric.mjs";

// 13. A contact's ID number stays masked until a reason is given, then shows and hides again on Hide now.
export async function f13RevealIdNumber(page) {
  const plain = randomNric();
  await go(page, "/contacts/new");
  await page.fill('[name="fullName"]', NAME + " Reveal " + state.stamp);
  await page.locator('[name="identificationType"]').selectOption("NRIC");
  await page.fill('[name="idNumber"]', plain);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/contacts\/c[a-z0-9]+$/, { timeout: 20000 });
  const main = page.locator("main");
  check(!(await main.innerText()).includes(plain), "the ID number masked on the contact page");
  const reveal = page.getByRole("button", { name: "Reveal", exact: true });
  await reveal.click();
  await page.getByLabel("Why do you need the full ID number?").waitFor();
  check(await reveal.last().isDisabled(), "Reveal disabled until a reason is given");
  await page.getByRole("button", { name: "Filing with ACRA" }).click();
  check(await reveal.last().isEnabled(), "Reveal enabled once the reason is filled");
  await reveal.last().click();
  await page.getByRole("button", { name: "Hide now" }).waitFor();
  check((await main.innerText()).includes(plain), "the full ID number shown");
  check((await main.innerText()).includes("Hides in"), "the countdown shown");
  await page.getByRole("button", { name: "Hide now" }).click();
  await reveal.first().waitFor();
  check(!(await main.innerText()).includes(plain), "the ID number masked again after Hide now");
  return "reason required, revealed, hidden";
}

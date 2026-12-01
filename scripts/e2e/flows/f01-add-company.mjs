import { NAME, STAMP } from "../lib/config.mjs";
import { check } from "../lib/check.mjs";
import { clickUntil } from "../lib/click-until.mjs";
import { go } from "../lib/go.mjs";
import { state } from "../lib/state.mjs";

// 1. Add a company with one officer and one shareholder.
export async function f01AddCompany(page) {
  state.stamp = STAMP;
  state.companyName = NAME + " Pte. Ltd.";
  state.shortName = NAME; // lists drop the "Pte. Ltd." suffix
  state.officerName = NAME + " Officer";
  state.shareholderName = NAME + " Holder";
  state.uen = "20" + STAMP.slice(-6) + "E";
  await go(page, "/companies/new");
  await page.fill('[name="uen"]', state.uen);
  await page.fill('[name="name"]', state.companyName);
  await page.fill('[data-date-field="incorporationDate"]', "2025-03-15");
  await page.selectOption('[name="fye"]', { label: "31 Dec" });
  await page.fill('[name="addrPostalCode"]', "049712");
  await page.fill('[name="addrBlock"]', "1");
  await page.fill('[name="addrStreetName"]', "Kopi Lane");
  await clickUntil(page.getByRole("button", { name: "More options for the new company" }), page.getByRole("button", { name: /^Add issued shares/ }));
  await page.getByRole("button", { name: /^Add issued shares/ }).click();
  await clickUntil(page.getByRole("button", { name: "Add officer" }), page.locator('[name="officers.0.name"]'));
  await page.fill('[name="officers.0.name"]', state.officerName);
  await page.selectOption('[name="officers.0.identificationType"]', { label: "Passport" });
  await page.fill('[name="officers.0.idNumber"]', "E2E" + STAMP.slice(-6));
  await page.fill('[data-date-field="officers.0.appointmentDate"]', "2025-03-15");
  await clickUntil(page.getByRole("button", { name: "Add shareholder" }), page.locator('[name="shareholders.0.name"]'));
  await page.fill('[name="shareholders.0.name"]', state.shareholderName);
  await page.fill('[name="shareholders.0.numberOfShares"]', "1000");
  await page.fill('[name="shareholders.0.percentageHeld"]', "100");
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/companies\/c[a-z0-9]+$/, { timeout: 20000 });
  state.companyId = new URL(page.url()).pathname.split("/").pop();
  await page.getByRole("heading", { level: 1, name: state.companyName }).waitFor({ timeout: 10000 });
  const text = await page.locator("main").innerText();
  check(text.includes(state.officerName), "officer listed on the company page");
  check(text.includes(state.shareholderName), "shareholder listed on the company page");
  return state.companyName + " created";
}

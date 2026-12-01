import { check } from "../lib/check.mjs";
import { go } from "../lib/go.mjs";
import { state } from "../lib/state.mjs";

// 14. Edit company with a bad postal code keeps the financial year end and the other typed values, then saves once fixed.
export async function f14EditCompanyKeepsValues(page) {
  const edit = "/companies/" + state.companyId + "/edit";
  await go(page, edit);
  const fye = page.locator('[name="fye"]');
  const before = await fye.inputValue();
  check(before !== "", "the company starts with a financial year end");
  const name = state.companyName + " Kept";
  await page.fill('[name="name"]', name);
  await page.fill('[name="addrStreetName"]', "Kopi Lane");
  await page.fill('[name="addrPostalCode"]', "99");
  await page.click('button[type="submit"]');
  await page.locator('[name="addrPostalCode"]').locator("xpath=ancestor::label[1]").getByRole("alert").waitFor();
  check(new URL(page.url()).pathname === edit, "still on the edit page after the error");
  check((await fye.inputValue()) === before, "the financial year end is unchanged after the error");
  check((await page.locator('[name="name"]').inputValue()) === name, "the typed name is kept");
  check((await page.locator('[name="addrStreetName"]').inputValue()) === "Kopi Lane", "the typed street is kept");
  check((await page.locator('[name="addrPostalCode"]').inputValue()) === "99", "the typed postal code is kept");
  check(await page.locator('[name="addrPostalCode"]').evaluate((el) => el === document.activeElement), "focus is on the first wrong field");
  await page.fill('[name="addrPostalCode"]', "049712");
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/companies\/c[a-z0-9]+$/, { timeout: 20000 });
  await go(page, edit);
  check((await page.locator('[name="fye"]').inputValue()) === before, "the financial year end is still saved after the fixed save");
  state.companyName = name;
  return "year end and typed values kept through the error";
}

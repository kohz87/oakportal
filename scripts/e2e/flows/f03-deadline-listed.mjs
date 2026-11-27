import { check } from "../lib/check.mjs";
import { go } from "../lib/go.mjs";
import { state } from "../lib/state.mjs";

// 3. The new company's deadlines appear on Deadlines.
export async function f03DeadlineListed(page) {
  check(state.companyId, "company from step 1");
  // The deadlines are planned a moment after the service is added, so look again for a while.
  let text = "";
  for (let attempt = 0; attempt < 10 && !text.includes(state.companyName + "\t"); attempt++) {
    if (attempt) await page.waitForTimeout(1500);
    await go(page, "/deadlines?view=table&companyId=" + state.companyId);
    text = await page.locator("main").innerText();
  }
  check(text.includes(state.companyName + "\t"), "a deadline row for the company");
  check(/agm|annual general meeting|annual-return|annual return/i.test(text), "an AGM or annual return deadline for the company");
  check(/\d{1,2} [A-Z][a-z]{2} 20\d\d/.test(text), "a due date in 'D Mon YYYY' form");
  return "deadline rows shown for the company";
}

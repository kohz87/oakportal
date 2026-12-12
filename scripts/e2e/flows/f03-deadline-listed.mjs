import { check } from "../lib/check.mjs";
import { go } from "../lib/go.mjs";
import { state } from "../lib/state.mjs";

// 3. The new company's deadlines appear on Deadlines.
export async function f03DeadlineListed(page) {
  check(state.companyId, "company from step 1");
  // Only real rows carry data-row-id; the "No deadlines match" row does not.
  // The deadlines are planned a moment after the service is added, so look again for a while.
  const rows = page.locator("main tbody tr[data-row-id]", { hasText: state.shortName });
  for (let attempt = 0; attempt < 10; attempt++) {
    if (attempt) await page.waitForTimeout(1500);
    await go(page, "/deadlines?view=table&companyId=" + state.companyId);
    if ((await rows.count()) > 0) break;
  }
  check((await rows.count()) > 0, "a deadline row for the company");
  const text = (await rows.allInnerTexts()).join("\n");
  check(/agm|annual general meeting|annual-return|annual return/i.test(text), "an AGM or annual return deadline for the company");
  check(/\d{1,2} [A-Z][a-z]{2} 20\d\d/.test(text), "a due date in 'D Mon YYYY' form");
  return "deadline rows shown for the company";
}

import { check } from "../lib/check.mjs";
import { go } from "../lib/go.mjs";

// 10. Home shows its cards, including the new company's overdue deadline.
export async function f10HomeCards(page) {
  await go(page, "/");
  const text = await page.locator("main").innerText();
  check(/Good (morning|afternoon|evening), /.test(text), "a greeting");
  check(/Need a fix/.test(text), "the Need a fix card");
  check(/For approval/.test(text), "the For approval card");
  check(/Due this week/.test(text), "the Due this week card");
  check(/Start here/.test(text), "the Start here card");
  check(/Annual general meeting/.test(text), "a filing named under Need a fix");
  return "Home cards present";
}

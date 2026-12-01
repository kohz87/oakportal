import { check } from "../lib/check.mjs";
import { go } from "../lib/go.mjs";

// 15. Type a date key by key into a date box on a form that tracks unsaved changes (the task's due date) and see all of it kept.
export async function f15TypeDateKeepsValue(page) {
  await go(page, "/tasks");
  const href = await page.locator('main a[href*="task=c"]').first().getAttribute("href");
  const id = new URL(href, "http://x").searchParams.get("task");
  check(id, "a task to open");
  await go(page, "/tasks/" + id);
  const box = page.locator('[data-date-field="dueDate"]').first();
  await box.waitFor();
  await box.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.type("15 Mar 2027", { delay: 40 });
  check((await box.inputValue()) === "15 Mar 2027", "the whole typed date is kept (got " + (await box.inputValue()) + ")");
  // The form now counts as changed, so leaving it asks first.
  return "typed 15 Mar 2027 into the due date and it stayed";
}

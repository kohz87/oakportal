// Clicks each step's selector in order. Returns null when all were clicked, else the first selector that was not found.
export async function runClicks(page, steps) {
  for (const step of steps || []) {
    const target = page.locator(step.click).first();
    try {
      // Waits for the control, so a click that starts a navigation has time to finish before the next step.
      await target.waitFor({ state: "visible", timeout: 5000 });
      await target.click({ timeout: 5000 });
    } catch {
      return step.click;
    }
  }
  return null;
}

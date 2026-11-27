// Clicks each step's selector in order. Returns null when all were clicked, else the first selector that was not found.
export async function runClicks(page, steps) {
  for (const step of steps || []) {
    const target = page.locator(step.click).first();
    if ((await target.count()) === 0) return step.click;
    try {
      await target.click({ timeout: 5000 });
    } catch {
      return step.click;
    }
  }
  return null;
}

// Clicks a button until the expected element shows. A click that lands before the page has
// hydrated does nothing, so the click is repeated a few times.
export async function clickUntil(button, expected) {
  for (let attempt = 0; attempt < 6; attempt++) {
    await button.click();
    if (await expected.first().isVisible().catch(() => false)) return;
    await expected.first().waitFor({ state: "visible", timeout: 1500 }).then(() => {}, () => {});
    if (await expected.first().isVisible().catch(() => false)) return;
  }
  throw new Error("Click had no effect: " + button);
}

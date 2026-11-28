// Chooses a company in the type-ahead company picker whose hidden field is `name`, inside scope (a dialog or main):
// types the search text, then clicks the matching option once the server search has answered.
export async function pickCompany(scope, name, search, label) {
  const box = scope.locator(`.cpick:has(input[type="hidden"][name="${name}"]) input[role="combobox"]`);
  await box.click();
  await box.fill(search);
  const option = scope.locator('.cpick-list [role="option"]', { hasText: label ?? search }).first();
  await option.waitFor({ state: "visible", timeout: 20000 });
  await option.click();
}

// Signs a public form's signature question the way a person does: click the box, choose Type, type the name, save. "Save
// signature" stays off until the picture of the name is drawn, and the click waits for that.
export async function signFormQuestion(page, name) {
  await page.getByText("Click here to draw, type or upload your signature").click();
  const box = page.getByRole("dialog", { name: "Create your signature" });
  await box.getByRole("tab", { name: "Type", exact: true }).click();
  await box.getByLabel("Type your full name").fill(name);
  await box.getByRole("button", { name: "Save signature" }).click();
  await box.waitFor({ state: "hidden" });
}

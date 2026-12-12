// Ticks "Upload without AI extraction" when it is offered; with no AI connector it is hidden, the page says so, and the upload already starts without AI.
export async function uploadWithoutAi(page) {
  const box = page.getByLabel("Upload without AI extraction");
  if ((await box.count()) > 0) {
    await box.check();
    return;
  }
  if ((await page.getByText("No AI connector is set up.").count()) === 0) throw new Error("Expected: the upload without AI box, or the notice that no AI connector is set up");
}

import { clickUntil } from "./click-until.mjs";
import { dialog } from "./dialog.mjs";

// Presses a button that opens a dialog, repeating the click if the page was not ready yet.
export async function openDialog(page, button) {
  await clickUntil(button, dialog(page));
}

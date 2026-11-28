import { readCssToken } from "@/lib/ui/read-css-token";
import { signatureFontLoaded } from "./signature-font-loaded";

export const FONT_NOT_LOADED = "The signature font did not load; try again.";

// Draws a typed name in the script font onto a transparent PNG and returns it as a data URL.
// Throws when the script font itself is not ready, so a signature is never saved in a fallback typeface.
export async function renderTypedSignature(text: string, family: string): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 180;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The signature could not be drawn.");
  if (!(await signatureFontLoaded(family))) throw new Error(FONT_NOT_LOADED);
  context.font = "90px " + family;
  context.fillStyle = readCssToken("--sig-ink-typed");
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 40);
  return canvas.toDataURL("image/png");
}

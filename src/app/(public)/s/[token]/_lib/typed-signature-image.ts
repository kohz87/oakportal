import { signatureFontLoaded } from "@/app/(staff)/profile/signature/_lib/signature-font-loaded";
import { readCssToken } from "@/lib/ui/read-css-token";
import { fitFontSize } from "./fit-font-size";

// A typed name drawn in the script font the page already ships with, as a 600 × 180 transparent PNG. Null when that font is not
// ready, so a signature is never made in a fallback typeface.
export async function typedSignatureImage(text: string, family: string): Promise<string | null> {
  if (!(await signatureFontLoaded(family))) return null;
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 180;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = readCssToken("--sig-ink-typed");
  context.textAlign = "center";
  context.textBaseline = "middle";
  const size = fitFontSize(
    (candidate) => {
      context.font = candidate + "px " + family;
      return context.measureText(text).width;
    },
    552,
    90,
    24,
  );
  context.font = size + "px " + family;
  context.fillText(text, canvas.width / 2, canvas.height / 2);
  return canvas.toDataURL("image/png");
}

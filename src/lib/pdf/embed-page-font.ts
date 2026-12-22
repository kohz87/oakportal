import { logger } from "@/lib/log/logger";
import { readFontFile } from "@/lib/pdf-fonts/read-font-file";
import { pageFontOf } from "@/lib/templates/page-font-of";

// One file for each look, not one variable font: Chrome cannot put a variable font into a PDF as an ordinary named font.
const FACES = [
  [400, "normal", "Gelasio-Regular.ttf"],
  [700, "normal", "Gelasio-Bold.ttf"],
  [400, "italic", "Gelasio-Italic.ttf"],
  [700, "italic", "Gelasio-BoldItalic.ttf"],
] as const;

// The page with its bundled font inside it, for the printer, which fetches nothing. Stored text only names the font. A page in another font comes
// back as it is; so does one whose font file is missing, which then prints in the next font it names.
export function embedPageFont(html: string): string {
  if (pageFontOf(html) !== "gelasio") return html;
  try {
    const css = FACES.map(
      ([weight, style, file]) => "@font-face{font-family:Gelasio;font-weight:" + weight + ";font-style:" + style + ";src:url(data:font/ttf;base64," + Buffer.from(readFontFile(file)).toString("base64") + ")}",
    ).join("");
    return html.replace("<style>", () => "<style>" + css);
  } catch (err) {
    logger.error("The bundled document font could not be read, so a document is printed in another font.", { error: err instanceof Error ? err.message : String(err) });
    return html;
  }
}

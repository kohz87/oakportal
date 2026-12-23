import { logger } from "@/lib/log/logger";
import { DOCUMENT_FONTS, type FontKey } from "@/lib/templates/letter/document-fonts";
import { bundledFonts } from "./bundled-fonts";
import { FONT_FACES } from "./font-faces";
import { nextFont } from "./next-font";
import { readFontFile } from "./read-font-file";

// The four faces of a document font as CSS with the files inside it. When they are not on the server, the next bundled font goes under its name, so the
// words never print in whatever the machine happens to have; the log says so.
export function fontFaceCss(key: FontKey): string {
  const { family, label } = DOCUMENT_FONTS[key];
  let left = bundledFonts();
  let printed = nextFont(key, left);
  while (printed) {
    const { files } = DOCUMENT_FONTS[printed];
    try {
      const css = FONT_FACES.map(
        ({ weight, style, file }) => "@font-face{font-family:" + family + ";font-weight:" + weight + ";font-style:" + style + ";src:url(data:font/ttf;base64," + Buffer.from(readFontFile(files + "-" + file + ".ttf")).toString("base64") + ")}",
      ).join("");
      if (printed !== key) logger.error("The files of the document font " + label + " are missing or cannot be read. Its words are printed in " + DOCUMENT_FONTS[printed].label + ".", { font: DOCUMENT_FONTS[key].files });
      return css;
    } catch (err) {
      logger.error("A document font could not be read.", { font: files, error: err instanceof Error ? err.message : String(err) });
      left = left.filter((one) => one !== printed);
      printed = nextFont(key, left);
    }
  }
  logger.error("No document font is on this server. Words in " + label + " are printed in a font of the machine.", { font: DOCUMENT_FONTS[key].files });
  return "";
}

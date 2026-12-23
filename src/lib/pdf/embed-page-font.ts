import { fontFaceCss } from "@/lib/pdf-fonts/font-face-css";
import { fontsInPage } from "./fonts-in-page";

// The page with its bundled fonts inside it, for the printer, which fetches nothing. Stored text only names them. A page that uses none
// comes back as it is.
export function embedPageFont(html: string): string {
  const css = fontsInPage(html).map(fontFaceCss).join("");
  return css === "" ? html : html.replace("<style>", () => "<style>" + css);
}

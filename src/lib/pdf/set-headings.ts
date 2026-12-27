import type { Page } from "puppeteer-core";
import type { PageFont } from "@/lib/templates/template-page-css";
import { keepHeadings } from "./keep-headings";

// Keeps the headings of a printable page with the words under them. A document from before the bundled font (template-page-css.ts) keeps its pages.
export async function setHeadings(page: Page, font: PageFont): Promise<void> {
  if (font === "georgia") return;
  await page.evaluate("globalThis.__name ??= (one) => one;(" + keepHeadings.toString() + ")(document.querySelector('main') ?? document.body)");
}

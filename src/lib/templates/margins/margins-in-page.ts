import type { PageMargins } from "@/lib/templates/template-page-css";
import { ownMarginsSchema } from "./page-margins-schema";

// The page margins a printable page was made with, read from its own styles (own-margins-css.ts), or null for the workspace's. Text that only looks like it changes nothing.
export function marginsInPage(html: string): PageMargins | null {
  const css = /<style>([^<]*)/.exec(html.slice(0, html.indexOf("</style>") + 1))?.[1] ?? "";
  const [top, right, bottom, left] = (/[}]main\{--oak-margins:([\d. ]+)\}$/.exec(css)?.[1] ?? "").split(" ").map((one) => (one === "" ? NaN : Number(one)));
  return ownMarginsSchema.safeParse({ top, right, bottom, left }).data ?? null;
}

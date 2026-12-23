import type { CSSProperties } from "react";
import type { PageMargins } from "@/lib/templates/template-page-css";
import { MARGIN_SIDES } from "./margin-sides";

// The margins of its own as the values the paper on screen reads (templates.css), so its lines are as long as in print. Nothing for a page without its own.
export function marginVars(margins: PageMargins | null): CSSProperties | undefined {
  return margins ? (Object.fromEntries(MARGIN_SIDES.map((side) => ["--doc-" + side, margins[side] + "mm"])) as CSSProperties) : undefined;
}

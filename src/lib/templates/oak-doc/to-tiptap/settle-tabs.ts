import { roundPoints } from "@/lib/templates/block-look/round-points";
import { OAK_TAB } from "@/lib/templates/tabs/tab-html";
import type { ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { Converter, WordFormat } from "./convert-types";
import { noteTab } from "./note-tab";
import { WORD_ALIGN } from "./word-align";

const USUAL_STEP = 720;
const MOST = 40;

// The tab stops of a paragraph with a tab in it, for its look: those it has in Word, and in a file whose usual stops are not every half inch the usual ones after them too. A kind of stop Oakportal has not is
// reported. Nothing for a paragraph without a tab.
export function settleTabs(cx: Converter, node: TiptapNode, { spacing, place }: WordFormat): Pick<ParagraphLook, "tabs"> {
  if (!node.content?.some((one) => one.type === OAK_TAB)) return {};
  cx.place = place;
  if (["center", "right"].includes(WORD_ALIGN[spacing.align] ?? "")) noteTab(cx, "align");
  for (const { kind, leader, at } of spacing.tabs) {
    const other = !["none", ""].includes(leader) ? "leader " + leader : kind !== "left" ? "stop " + kind : at < 0 ? "stop outside" : null;
    if (other) noteTab(cx, "stop", other);
  }
  const stops = spacing.tabs.filter((tab) => tab.at > 0).map((tab) => tab.at);
  const last = stops.at(-1) ?? 0;
  const usual = cx.tabStep === USUAL_STEP || cx.tabStep < 20 ? [] : Array.from({ length: MOST }, (_, index) => (Math.floor(last / cx.tabStep) + index + 1) * cx.tabStep).filter((at) => at <= cx.textWidth);
  const tabs = [...new Set([...stops, ...usual].map((at) => roundPoints(at / 20)))].slice(0, MOST);
  return tabs.length > 0 ? { tabs } : {};
}

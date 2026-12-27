import type { Editor } from "@tiptap/react";
import { DecorationSet } from "@tiptap/pm/view";
import type { PageMargins } from "@/lib/templates/template-page-css";
import type { SheetBox } from "@/lib/templates/sheets/sheet-box";
import type { PrintedCopy, SheetBreak, SheetCut } from "@/lib/templates/sheets/sheet-types";
import { sheetZoom, type SeenZoom, type SheetZoom } from "@/lib/templates/sheets/sheet-zoom";
import { sumSheets } from "@/lib/templates/sheets/sum-sheets";
import { drawSheets } from "./draw-sheets";
import { hasCutTables } from "./has-cut-tables";
import { holdPlace } from "./hold-place";
import { ROOM } from "./make-room";
import type { SheetRuler } from "./make-sheet-ruler";
import { placeCuts } from "./place-cuts";
import { placeRooms } from "./place-rooms";
import { pressBesideText } from "./press-beside-text";
import { CUT, putOwnCut, type OwnCut } from "./put-own-cut";
import { putOwnRoom, type OwnRoom } from "./put-own-room";
import { SHEET_ROOMS } from "./sheet-rooms";
import { sheetStyle } from "./sheet-style";
import { topLine } from "./top-line";
import { takeOutOwnCuts } from "./take-out-own-cuts";
import { takeOutOwnRooms } from "./take-out-own-rooms";

export type SheetSetting = {
  box: SheetBox;
  own: PageMargins | null;
  textWidthMm: number;
  header: string;
  footer: string;
  // What it prints now, and what that depends on beside the text of the editor.
  copy: (follows: boolean) => Promise<PrintedCopy>;
  // How large somebody wants the sheets, and who is told how large they are.
  zoom?: SheetZoom;
  onSeen?: (seen: SeenZoom) => void;
};
export type SheetParts = { name: string; room: HTMLElement; paper: HTMLElement; layer: HTMLElement; style: HTMLStyleElement };
export type RunningSheets = { follow: () => void; resize: () => void; destroy: () => void };

// The breaks follow this long after the last letter, and this long after the first at most.
const PAUSE = 400;
const MOST = 2000;
// Narrower than this part of the sheet the letters would be too small: the page is then as wide as the screen, with one sheet for each page, as long as its words.
const LEAST = 0.66;
const PHONE = { top: 28, side: 18 };

// Keeps the text of an editor on sheets as it prints: asks the ruler where the pages start whenever the text changed, makes room there, and sets the height of the rooms whenever anything grew. get gives the setting as it is now.
export function runSheets(editor: Editor, { name, room, paper, layer, style }: SheetParts, get: () => SheetSetting): RunningSheets {
  let ruler: SheetRuler | null = null;
  let breaks: SheetBreak[] = [];
  let heights: number[] = [];
  let own: OwnRoom[] = [];
  let ownCuts: OwnCut[] = [];
  let pages = 1;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waitingSince = 0;
  let isRuling = false;
  let isStale = false;
  let isGone = false;
  let seen: SeenZoom | null = null;
  // The width the sheets were laid out for, and the line that stood at the top of the window then.
  let wide = 0;
  let keep: (() => void) | null = null;
  const { view } = editor;
  const nameOf = (index: number) => name + "-" + index;

  // Sets every room so that its page starts on its sheet, and the sheets under the text.
  const settle = () => {
    if (isGone || view.isDestroyed || room.clientWidth === 0) return;
    const { box, header, footer, zoom: wish = 1, onSeen } = get();
    const fit = room.clientWidth / box.width;
    const zoom = sheetZoom(wish, fit);
    const flow = fit < LEAST;
    if (seen?.zoom !== zoom || seen.fit !== fit) onSeen?.((seen = { zoom, fit, flow }));
    paper.style.zoom = flow || zoom === 1 ? "" : String(zoom);
    paper.style.setProperty("--oak-line", flow || zoom === 1 ? "0px" : -1 / (zoom * window.devicePixelRatio) + "px");
    paper.toggleAttribute("data-flow", flow);
    const top = flow ? PHONE.top : box.top;
    const width = flow ? room.clientWidth - 2 * PHONE.side : box.textWidth;
    const size = flow ? { top, textHeight: 0, height: 2 * PHONE.top, flow } : { top, textHeight: box.textHeight, height: box.height };
    for (const one of own) if (!one.box()?.isConnected || !paper.querySelector("[" + ROOM + '="' + one.name + '"]')) putOwnRoom(one);
    for (const one of ownCuts) if (!one.box()?.isConnected || !paper.querySelector("[" + CUT + '="' + one.name + '"]')) putOwnCut(one);
    // A row that is cut over two pages needs a second reading, seldom a third.
    for (let turn = 0; turn < 6; turn++) {
      const edge = paper.getBoundingClientRect();
      const scale = edge.width / paper.offsetWidth || 1;
      const from = (view.dom.getBoundingClientRect().top - edge.top) / scale;
      const found = breaks.flatMap((one, index) => {
        const mark = paper.querySelector("[" + ROOM + '="' + nameOf(index) + '"]');
        if (!mark?.getClientRects().length) return [];
        const place = mark.getBoundingClientRect();
        return [{ index, page: one.page, top: flow ? 0 : one.top, at: ((mark.classList.contains("oak-room") ? place.bottom : place.top) - edge.top) / scale, height: heights[index] ?? 0 }];
      });
      const last = [...view.dom.children].findLast((block) => block.getBoundingClientRect().height > 0);
      const sums = sumSheets({ rooms: found, end: last ? (last.getBoundingClientRect().bottom - edge.top) / scale : top, ...size });
      const isSettled = found.every(({ height }, at) => Math.abs(sums.heights[at]! - height) < 0.25);
      if (!isSettled) found.forEach(({ index }, at) => (heights[index] = sums.heights[at]!));
      const css = sheetStyle(name, found.map(({ index }) => nameOf(index)), { ...sums, heights: found.map(({ index }) => heights[index] ?? 0) }, { from, top, width }, { ...box, tops: found.map(({ index }) => breaks[index]!.top), wides: found.map(({ index }) => breaks[index]!.wide ?? 0) });
      if (style.textContent !== css) style.textContent = css;
      if (!isSettled) continue;
      drawSheets(layer, sums.sheets, { header, footer, named: flow });
      break;
    }
    paper.dataset.pages = String(pages);
    wide = room.clientWidth;
  };

  const put = (found: { breaks: SheetBreak[]; cuts: SheetCut[]; pages: number }) => {
    pages = found.pages;
    const hold = holdPlace(view);
    const before = own.length + ownCuts.length;
    takeOutOwnRooms(paper, own);
    takeOutOwnCuts(paper, ownCuts);
    const placed = placeRooms(view, found.breaks, nameOf);
    const cuts = placeCuts(view, found.cuts, name + "-cut");
    const drawn = [...placed.rooms, ...cuts.marks];
    ownCuts = cuts.own;
    const now = SHEET_ROOMS.getState(view.state)?.find() ?? [];
    const say = (one: { from: number; to: number; spec: { key?: string } }) => one.from + ":" + one.to + ":" + (one.spec.key ?? "");
    const isSame = found.breaks.length === breaks.length && now.map(say).sort().join() === drawn.map(say).sort().join();
    if (isSame && before === 0 && placed.own.length + cuts.own.length === 0) {
      breaks = found.breaks;
      return settle();
    }
    // A page that starts where it did keeps its height until it is measured, so that little moves.
    heights = found.breaks.map((_, index) => heights[index] ?? 0);
    breaks = found.breaks;
    own = placed.own;
    if (!isSame) view.dispatch(view.state.tr.setMeta(SHEET_ROOMS, DecorationSet.create(view.state.doc, drawn)).setMeta("addToHistory", false));
    own.forEach(putOwnRoom);
    ownCuts.forEach(putOwnCut);
    settle();
    hold();
  };

  const rule = async () => {
    if (isGone || view.isDestroyed) return;
    // Not while a letter is being put together from several keys: the editor must leave that line alone. The end of that looks again.
    if (isRuling || view.composing) return void (isStale = true);
    isRuling = true;
    isStale = false;
    waitingSince = 0;
    const { doc } = view.state;
    try {
      const { box, own: margins, textWidthMm, copy } = get();
      const [printed, { makeSheetRuler }] = await Promise.all([copy(editor.storage.sheetRooms.follows), import("./make-sheet-ruler")]);
      if (isGone) return;
      ruler ??= makeSheetRuler();
      const found = await ruler.measure(printed, box, { own: margins, textWidthMm, joined: hasCutTables(doc) });
      if (isGone || view.isDestroyed) return;
      if (view.state.doc !== doc || view.composing) isStale = true;
      else put(found);
    } finally {
      isRuling = false;
      if (isStale && !isGone && !view.composing) wait();
    }
  };
  const composed = () => isStale && wait();
  const press = (event: MouseEvent) => pressBesideText(editor, paper, event);
  const wait = () => {
    clearTimeout(timer);
    waitingSince ||= performance.now();
    timer = setTimeout(() => void rule(), Math.max(0, Math.min(PAUSE, waitingSince + MOST - performance.now())));
  };

  // The page scrolled: not by a change of width, whose sheets are still to come.
  const look = () => {
    if (!view.isDestroyed && room.clientWidth === wide) keep = topLine(view);
  };
  window.addEventListener("scroll", look, { passive: true });

  // Everything that makes the text higher or lower is seen here before it is painted.
  const watcher = new ResizeObserver(() => {
    // Another width moves everything, and by now it has: the line that was at the top before comes back there.
    const back = wide !== 0 && room.clientWidth !== wide ? keep : null;
    settle();
    if (back) back();
    else look();
  });
  watcher.observe(view.dom);
  watcher.observe(room);
  view.dom.addEventListener("compositionend", composed);
  paper.addEventListener("click", press);
  settle();
  void rule();
  return {
    follow: wait,
    // The pages start where they did: the ruler has no zoom.
    resize: () => {
      const back = topLine(view);
      settle();
      back?.();
    },
    destroy: () => {
      isGone = true;
      clearTimeout(timer);
      watcher.disconnect();
      window.removeEventListener("scroll", look);
      view.dom.removeEventListener("compositionend", composed);
      paper.removeEventListener("click", press);
      ruler?.destroy();
    },
  };
}

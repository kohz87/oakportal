import type { Page } from "puppeteer-core";

export type SheetPage = { text: string; top: number; height: number };

// Waits until the sheets of the editor on the page stand still, and gives the letters on each, without spaces: by where they are on the screen, not by where the breaks were put.
export async function readSheetPages(page: Page): Promise<SheetPage[]> {
  await page.evaluate(async () => {
    const look = () => document.querySelector(".oak-paper + *, .oak-sheets-room style")?.textContent + "|" + document.querySelector<HTMLElement>(".oak-paper")!.dataset.pages;
    let [last, still] = ["", 0];
    // The breaks follow 400 ms after a change.
    for (let turn = 0; turn < 100 && still < 7; turn++) {
      await new Promise((done) => setTimeout(done, 100));
      const now = look();
      still = now === last ? still + 1 : 0;
      last = now;
    }
  });
  return page.evaluate(() => {
    const sheets = [...document.querySelectorAll(".oak-sheet")].map((sheet) => sheet.getBoundingClientRect());
    const texts = sheets.map(() => "");
    const text = document.querySelector(".oak-paper .ProseMirror")!;
    const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    const range = document.createRange();
    while (walk.nextNode()) {
      const node = walk.currentNode;
      if (node instanceof Element) {
        // The name of a field of a template, which the style sheet draws in the place of its code.
        if (!node.matches(".tpl-token-named,.tpl-ref")) continue;
        const { top, bottom } = node.getClientRects()[0] ?? { top: -1, bottom: -1 };
        const on = sheets.findIndex((sheet) => (top + bottom) / 2 >= sheet.top && (top + bottom) / 2 <= sheet.bottom);
        if (on >= 0) texts[on] += (node.getAttribute("data-label") ?? "").replace(/\s/g, "");
        continue;
      }
      if (!(node instanceof Text) || node.parentElement!.closest(".tpl-token-code,.tpl-sign-for,.tpl-link-line")) continue;
      for (const letter of node.data.matchAll(/\S/g)) {
        range.setStart(node, letter.index);
        range.setEnd(node, letter.index + 1);
        const rects = range.getClientRects();
        const place = rects[rects.length - 1];
        if (!place) continue;
        const middle = (place.top + place.bottom) / 2;
        const on = sheets.findIndex((sheet) => middle >= sheet.top && middle <= sheet.bottom);
        if (on < 0) throw new Error("a letter stands between two sheets: " + node.data.slice(0, 60));
        texts[on] += letter[0];
      }
    }
    return sheets.map((sheet, index) => ({ text: texts[index]!, top: Math.round(sheet.top - sheets[0]!.top), height: Math.round(sheet.height) }));
  });
}

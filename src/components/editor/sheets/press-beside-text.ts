import { TextSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";

// A press in the margins of a page or between two pages puts the cursor in the nearest line, at the letter nearest to it, as in Word. The paper there is no part of the text, so what is typed would be lost. The end of a drag over words lands here too: those stay
// chosen.
export function pressBesideText(editor: Editor, paper: Element, { target, clientX, clientY }: MouseEvent): void {
  const { view } = editor;
  const away = (at: number, from: number, to: number) => Math.max(from - at, at - to, 0);
  // The box round the text is what a press meets where the text is cut out between two sheets.
  const isBeside = target === paper || target === view.dom.parentElement || (target instanceof Element && target.closest(".oak-room") !== null);
  if (!isBeside || !editor.isEditable || !(getSelection()?.isCollapsed ?? true)) return;
  const blocks: { block: HTMLElement; off: number }[] = [];
  view.state.doc.descendants((node, pos) => {
    if (!node.isTextblock) return;
    const block = view.nodeDOM(pos);
    if (!(block instanceof HTMLElement) || block.getClientRects().length === 0) return;
    const { top, bottom } = block.getBoundingClientRect();
    blocks.push({ block, off: away(clientY, top, bottom) });
  });
  let best: { node: Node; line: DOMRect; down: number; across: number } | null = null;
  const look = (node: Node, line: DOMRect) => {
    const [down, across] = [away(clientY, line.top, line.bottom), away(clientX, line.left, line.right)];
    if (!best || down < best.down || (down === best.down && across < best.across)) best = { node, line, down, across };
  };
  const range = document.createRange();
  for (const { block, off } of blocks.sort((a, b) => a.off - b.off)) {
    if (best && off > (best as { down: number }).down) break;
    const walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    let isEmpty = true;
    while (walk.nextNode()) {
      range.selectNodeContents(walk.currentNode);
      for (const line of range.getClientRects()) {
        look(walk.currentNode, line);
        isEmpty = false;
      }
    }
    if (isEmpty) look(block, block.getBoundingClientRect());
  }
  if (!best) return;
  const { node, line } = best as { node: Node; line: DOMRect };
  let offset = 0;
  if (node instanceof Text) {
    let least = Infinity;
    for (let at = 0; at < node.length; at++) {
      range.setStart(node, at);
      range.setEnd(node, at + 1);
      const { top, bottom, left, right } = range.getBoundingClientRect();
      if ((top + bottom) / 2 < line.top || (top + bottom) / 2 > line.bottom) continue;
      for (const [side, x] of [[0, left], [1, right]] as const) if (Math.abs(x - clientX) < least) [least, offset] = [Math.abs(x - clientX), at + side];
    }
  }
  view.dispatch(view.state.tr.setSelection(TextSelection.near(view.state.doc.resolve(view.posAtDOM(node, offset, -1)))));
  view.focus();
}

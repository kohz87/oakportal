import { CUT, type OwnCut } from "./put-own-cut";

// Takes what put-own-cut.ts put in out again, and joins the words it parted.
export function takeOutOwnCuts(paper: Element, own: readonly OwnCut[]): void {
  if (own.length === 0) return;
  const parents = new Set<Node>();
  for (const mark of paper.querySelectorAll<HTMLElement>("[" + CUT + "]")) {
    if (mark.nodeName === "TABLE") {
      mark.style.width = "";
      mark.removeAttribute(CUT);
      continue;
    }
    parents.add(mark.parentNode!);
    mark.replaceWith(...mark.childNodes);
  }
  parents.forEach((parent) => parent.normalize());
}

const BLOCK = "p,h1,h2,h3,h4,pre,hr,ul,ol,table,div,blockquote,main,section";
const HOLDS = "main,div,blockquote,li,td,th,section";

// Words and pictures of an older document that stand in no paragraph, each run of them put in a box (data-loose) without any look of its own, so that it prints as before. The editor makes one paragraph of such a run: with the boxes the two have the
// same blocks, and the pages are right before anybody types.
export function wrapLooseLines(body: HTMLElement): void {
  for (const holder of [body, ...body.querySelectorAll<HTMLElement>(HOLDS)]) {
    const isPlace = holder.matches("li,td,th");
    const runs: Node[][] = [[]];
    for (const node of holder.childNodes) {
      if (node instanceof Element && node.matches(BLOCK)) runs.push([]);
      else runs.at(-1)!.push(node);
    }
    const isBare = runs.length === 1;
    for (const run of runs) {
      const holdsWords = run.some((node) => node.textContent!.trim() !== "" || (node instanceof Element && (node.matches("img,br") || node.querySelector("img,br"))));
      // An empty cell has an empty paragraph in the editor.
      if (!holdsWords && !(isPlace && isBare)) continue;
      const box = holder.ownerDocument.createElement("div");
      box.dataset.loose = "";
      if (run[0]) (run[0] as ChildNode).before(box);
      else holder.append(box);
      box.append(...run);
    }
  }
}

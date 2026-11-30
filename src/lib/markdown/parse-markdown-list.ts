import { matchMarkdownListItem } from "./match-markdown-list-item";
import { parseMarkdownInline } from "./parse-markdown-inline";
import type { MdList } from "./markdown-types";

const MAX_LEVELS = 3;

interface Frame {
  indent: number;
  list: MdList;
}

// A bullet or numbered list starting at lines[start]. An item indented two or more spaces past the item above it nests
// under it (three levels at most; deeper items sit at the third level). A bullet list followed by a numbered one, or the
// reverse, is two lists, so the read stops there. Blank lines between items keep one list; an indented line under an item
// continues it.
export function parseMarkdownList(lines: readonly string[], start: number): { list: MdList; next: number } {
  const first = matchMarkdownListItem(lines[start]);
  const root: MdList = { type: "list", ordered: first?.ordered ?? false, start: first?.number ?? 1, items: [] };
  const stack: Frame[] = [{ indent: first?.indent ?? 0, list: root }];
  const texts = new Map<MdList["items"][number], string>();
  let last: MdList["items"][number] | null = null;
  let j = start;
  while (j < lines.length) {
    const line = lines[j];
    if (line.trim() === "") {
      let k = j;
      while (k < lines.length && lines[k].trim() === "") k++;
      if (k < lines.length && matchMarkdownListItem(lines[k])) {
        j = k;
        continue;
      }
      break;
    }
    const item = matchMarkdownListItem(line);
    if (!item) {
      // An unindented line is a new block; an indented one carries on the last item.
      if (!last || !/^( {2,}|\t)/.test(line)) break;
      texts.set(last, (texts.get(last) ?? "") + "\n" + line.trim());
      j++;
      continue;
    }
    if (stack.length === 1 && item.indent < stack[0].indent + 2 && item.ordered !== root.ordered) break;
    while (stack.length > 1 && item.indent < stack[stack.length - 1].indent) stack.pop();
    let top = stack[stack.length - 1];
    if (last && item.indent >= top.indent + 2 && stack.length < MAX_LEVELS) {
      const nested: MdList = { type: "list", ordered: item.ordered, start: item.number, items: [] };
      last.children.push(nested);
      top = { indent: item.indent, list: nested };
      stack.push(top);
    }
    last = { content: [], children: [] };
    top.list.items.push(last);
    texts.set(last, item.text);
    j++;
  }
  for (const [entry, text] of texts) entry.content = parseMarkdownInline(text);
  return { list: root, next: j };
}

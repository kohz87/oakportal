import type { MdList } from "@/lib/markdown/markdown-types";
import { MarkdownInline } from "./MarkdownInline";

export interface MarkdownListProps {
  list: MdList;
}

// A bullet or numbered list, with its nested lists inside the item they belong to.
export function MarkdownList({ list }: MarkdownListProps) {
  const items = list.items.map((item, i) => (
    <li key={i}>
      <MarkdownInline nodes={item.content} />
      {item.children.map((child, c) => (
        <MarkdownList key={c} list={child} />
      ))}
    </li>
  ));
  return list.ordered ? <ol start={list.start}>{items}</ol> : <ul>{items}</ul>;
}

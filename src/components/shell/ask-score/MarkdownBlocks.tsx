import type { MdBlock } from "@/lib/markdown/markdown-types";
import { MarkdownInline } from "./MarkdownInline";
import { MarkdownList } from "./MarkdownList";
import { MarkdownTable } from "./MarkdownTable";

export interface MarkdownBlocksProps {
  blocks: readonly MdBlock[];
}

// Page-level headings are not used inside the window: # to ### become h3 to h5 and the smaller levels h6, and the class
// carries the source level so the stylesheet sizes them (h4 to h6 look small).
const HEADING_TAG = ["h3", "h4", "h5", "h6", "h6", "h6"] as const;

// The parsed answer as elements, block by block. Every string reaches the page as a React child or attribute, so React
// escapes it; nothing here sets raw HTML.
export function MarkdownBlocks({ blocks }: MarkdownBlocksProps) {
  return (
    <>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "heading": {
            const Tag = HEADING_TAG[block.level - 1];
            return (
              <Tag key={i} className={"md-h md-h" + block.level}>
                <MarkdownInline nodes={block.children} />
              </Tag>
            );
          }
          case "paragraph":
            return (
              <p key={i}>
                <MarkdownInline nodes={block.children} />
              </p>
            );
          case "code":
            return (
              <pre key={i}>
                <code>{block.text}</code>
              </pre>
            );
          case "list":
            return <MarkdownList key={i} list={block} />;
          case "quote":
            return (
              <blockquote key={i}>
                <MarkdownBlocks blocks={block.children} />
              </blockquote>
            );
          case "rule":
            return <hr key={i} />;
          case "table":
            return <MarkdownTable key={i} align={block.align} head={block.head} rows={block.rows} />;
        }
      })}
    </>
  );
}

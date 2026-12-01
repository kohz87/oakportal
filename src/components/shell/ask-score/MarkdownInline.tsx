import { Fragment } from "react";
import type { MdInline } from "@/lib/markdown/markdown-types";
import { friendlyDates } from "./friendly-dates";

export interface MarkdownInlineProps {
  nodes: readonly MdInline[];
}

// Inline Markdown as plain elements. Text goes in as React children (escaped by React); links open in a new tab with
// noopener, noreferrer and nofollow, and only carry an address the parser already limited to http, https and mailto.
export function MarkdownInline({ nodes }: MarkdownInlineProps) {
  return (
    <>
      {nodes.map((node, i) => {
        switch (node.type) {
          case "text":
            return <Fragment key={i}>{friendlyDates(node.text)}</Fragment>;
          case "br":
            return <br key={i} />;
          case "code":
            return <code key={i}>{node.text}</code>;
          case "strong":
            return (
              <strong key={i}>
                <MarkdownInline nodes={node.children} />
              </strong>
            );
          case "em":
            return (
              <em key={i}>
                <MarkdownInline nodes={node.children} />
              </em>
            );
          case "link":
            return (
              <a key={i} href={node.href} target="_blank" rel="noopener noreferrer nofollow">
                <MarkdownInline nodes={node.children} />
              </a>
            );
        }
      })}
    </>
  );
}

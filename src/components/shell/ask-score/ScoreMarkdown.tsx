import { useMemo } from "react";
import { parseMarkdown } from "@/lib/markdown/parse-markdown";
import { MarkdownBlocks } from "./MarkdownBlocks";

export interface ScoreMarkdownProps {
  text: string;
}

// Score's answer as formatted Markdown (tables, lists, headings, bold, code, links), the way it reads in Score. The text
// is parsed into a small tree and drawn with plain elements, so raw HTML in an answer shows as text. The window reloads
// every few seconds while a question is open, so the parse is kept per answer text instead of repeated on every render.
export function ScoreMarkdown({ text }: ScoreMarkdownProps) {
  const blocks = useMemo(() => parseMarkdown(text), [text]);
  return (
    <div className="ask-answer md">
      <MarkdownBlocks blocks={blocks} />
    </div>
  );
}

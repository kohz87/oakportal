"use client";

import { ScoreMarkdown } from "@/components/shell/ask-score/ScoreMarkdown";

// One saved message, drawn as Markdown (bold, lists, tables) the way answers read elsewhere. Client side because ScoreMarkdown is.
export function ConversationMessage({ text }: { text: string }) {
  return <ScoreMarkdown text={text} />;
}

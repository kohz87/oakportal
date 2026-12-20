import { Fragment, type ReactNode } from "react";
import { KeyValue } from "@/components/ui/KeyValue";
import type { RepeatEntries } from "@/server/forms/repeat/build-repeat-entries";
import { RepeatEntryCards } from "./RepeatEntryCards";

export type AnswerListItem = { kind: "pair"; label: string; value: ReactNode } | { kind: "repeat"; data: RepeatEntries };

// The answers of a response or draft in question order: plain questions as one list, and each repeating section as its entry cards.
export function AnswerItemList({ items }: { items: readonly AnswerListItem[] }) {
  const blocks: ({ kind: "pairs"; pairs: (readonly [string, ReactNode])[] } | { kind: "repeat"; data: RepeatEntries })[] = [];
  for (const item of items) {
    if (item.kind === "repeat") {
      blocks.push(item);
      continue;
    }
    const last = blocks[blocks.length - 1];
    if (last?.kind === "pairs") last.pairs.push([item.label, item.value]);
    else blocks.push({ kind: "pairs", pairs: [[item.label, item.value]] });
  }
  return (
    <div className="rsp-list">
      {blocks.map((block, index) => (
        <Fragment key={index}>{block.kind === "pairs" ? <KeyValue pairs={block.pairs} /> : <RepeatEntryCards data={block.data} />}</Fragment>
      ))}
    </div>
  );
}

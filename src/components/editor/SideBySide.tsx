"use client";

import { useState, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

export interface SideBySideProps {
  side: ReactNode;
  children: ReactNode;
}

const VIEWS = [
  { value: "side", label: "Sections" },
  { value: "text", label: "Text" },
];

// The template editor's two columns: the sections at the left, the text at the right. On a small screen one of them shows at a time.
export function SideBySide({ side, children }: SideBySideProps) {
  const [view, setView] = useState("text");
  return (
    <div className={"tpl-two tpl-show-" + view}>
      <div className="tpl-view">
        <SegmentedControl label="Show" items={VIEWS} value={view} onChange={setView} />
      </div>
      <div className="tpl-side">{side}</div>
      {children}
    </div>
  );
}

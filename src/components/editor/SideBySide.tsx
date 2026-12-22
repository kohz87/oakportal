"use client";

import { useState, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

export interface SideBySideProps {
  side: ReactNode;
  children: ReactNode;
  /** What the two are called on a small screen. */
  labels?: readonly [side: string, text: string];
}

// The two columns of an editor: the sections or questions at the left, the text at the right. On a small screen one of them shows at a time.
export function SideBySide({ side, children, labels = ["Sections", "Text"] }: SideBySideProps) {
  const [view, setView] = useState("text");
  return (
    <div className={"tpl-two tpl-show-" + view}>
      <div className="tpl-view">
        <SegmentedControl label="Show" items={[{ value: "side", label: labels[0] }, { value: "text", label: labels[1] }]} value={view} onChange={setView} />
      </div>
      <div className="tpl-side">{side}</div>
      {children}
    </div>
  );
}

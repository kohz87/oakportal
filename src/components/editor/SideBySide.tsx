"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { cx } from "@/components/ui/cx";

export interface SideBySideProps {
  side: ReactNode;
  children: ReactNode;
  /** What the switch on a small screen calls each half. */
  labels?: { side: string; text: string };
  /** The half a small screen shows first. */
  start?: "side" | "text";
  /** Two columns of the same width. */
  even?: boolean;
  /** The width of the paper at the right (--doc-width), when it is not A4. */
  style?: CSSProperties;
}

// The two columns of an editor: the sections or questions at the left, the text at the right. On a small screen one of them shows at a time.
export function SideBySide({ side, children, labels = { side: "Sections", text: "Text" }, start = "text", even, style }: SideBySideProps) {
  const [view, setView] = useState<string>(start);
  return (
    <div className={cx("tpl-two tpl-show-" + view, even && "tpl-even")} style={style}>
      <div className="tpl-view">
        <SegmentedControl label="Show" items={[{ value: "side", label: labels.side }, { value: "text", label: labels.text }]} value={view} onChange={setView} />
      </div>
      <div className="tpl-side">{side}</div>
      {children}
    </div>
  );
}

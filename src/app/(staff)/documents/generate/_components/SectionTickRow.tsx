"use client";

import { useId, type ReactNode } from "react";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";

export interface SectionTickRowProps {
  section: SectionAttrs;
  on: boolean;
  /** Why, in a line under the name. */
  reason: string;
  /** True when it differs from company to company, so one tick cannot say it. */
  mixed?: boolean;
  onChange: (on: boolean) => void;
  /** A button at the end of the row. */
  children?: ReactNode;
}

// One section with its tick. A required one is always ticked and cannot be changed.
export function SectionTickRow({ section, on, reason, mixed = false, onChange, children }: SectionTickRowProps) {
  const id = useId();
  return (
    <div className="li sec-tick">
      <input
        type="checkbox"
        id={id}
        checked={on}
        disabled={section.use === "required"}
        aria-describedby={id + "-why"}
        ref={(box) => {
          if (box) box.indeterminate = mixed;
        }}
        onChange={(event) => onChange(event.target.checked)}
      />
      <label className="a" htmlFor={id}>
        <b>{sectionLabel(section.title)}</b>
        <span id={id + "-why"}>{reason}</span>
      </label>
      {children}
    </div>
  );
}

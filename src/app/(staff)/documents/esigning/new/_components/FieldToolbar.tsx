"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui";
import { toolbarPlacement, type ToolbarPlacement } from "../_lib/toolbar-placement";
import type { WizardField } from "../_lib/wizard-types";

export interface FieldToolbarProps {
  field: WizardField;
  summary: string;
  onDelete: () => void;
}

// The small bar attached to the selected field: what it is, and a Delete button big enough for a finger. It sits above
// or below the field (whichever has room), never on the resize handle in the field's bottom right corner.
export function FieldToolbar({ field, summary, onDelete }: FieldToolbarProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<ToolbarPlacement>({ vertical: "above", left: 0 });
  const { x, y, width, height } = field.rect;

  // Measure the page the bar sits on, and again when it is resized or the field moves.
  useLayoutEffect(() => {
    const page = ref.current?.closest(".fpage");
    if (!page) return;
    const bar = ref.current;
    const measure = () => {
      if (!bar) return;
      const box = page.getBoundingClientRect();
      // The size and gap of the bar come from the stylesheet (--fld-bar-w, --fld-bar-h, --fld-bar-gap), so there is one source.
      const gap = parseFloat(getComputedStyle(bar).getPropertyValue("--fld-bar-gap")) || 6;
      setPlacement(toolbarPlacement({ x, y, width, height }, box, { width: bar.offsetWidth, height: bar.offsetHeight }, gap));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(page);
    return () => observer.disconnect();
  }, [x, y, width, height]);

  const style = {
    "--x": x * 100 + "%",
    "--y": y * 100 + "%",
    "--w": width * 100 + "%",
    "--h": height * 100 + "%",
    "--bar-left": placement.left + "px",
  } as CSSProperties;
  return (
    <div
      ref={ref}
      className={"fld-bar " + placement.vertical}
      style={style}
      role="toolbar"
      aria-label="Field toolbar"
      onPointerDown={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="fld-bar-text">{summary}</span>
      <Button variant="danger" size="sm" aria-label="Delete field" onClick={onDelete}>
        Delete
      </Button>
    </div>
  );
}

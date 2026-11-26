"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui";

export interface FoldPanelProps {
  label: string;
  children: ReactNode;
}

// A button that shows its form in place. Used inside the drawer so no dialog stacks on top of it.
export function FoldPanel({ label, children }: FoldPanelProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="stack">
      <Button aria-expanded={open} onClick={() => setOpen((current) => !current)}>
        {label}
      </Button>
      {open ? children : null}
    </div>
  );
}

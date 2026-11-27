"use client";

import { useState, type ReactNode } from "react";
import { Button, Dialog, MoreMenu } from "@/components/ui";

// The card's single "…": draw, upload or save initials. The specimen cards open in a dialog so the page keeps the mockup's one card.
export function SpecimenMoreMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <MoreMenu label="More ways to save a signature">
        {(close) => (
          <button
            type="button"
            onClick={() => {
              close();
              setOpen(true);
            }}
          >
            Draw, upload or initials…
          </button>
        )}
      </MoreMenu>
      <Dialog open={open} onClose={() => setOpen(false)} label="Draw, upload or initials">
        <div className="spec-grid">{children}</div>
        <div className="acts">
          <Button onClick={() => setOpen(false)}>Close</Button>
        </div>
      </Dialog>
    </>
  );
}

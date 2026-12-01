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
        <h2>Signature and initials</h2>
        <p className="foot-note">Draw with your mouse or finger inside the box, or upload a PNG. Choose Save under the box to keep it; closing without saving discards the drawing.</p>
        <div className="spec-grid">{children}</div>
        <div className="acts">
          <Button onClick={() => setOpen(false)}>Close</Button>
        </div>
      </Dialog>
    </>
  );
}

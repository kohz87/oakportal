"use client";

import { Button, Dialog } from "@/components/ui";
import { ManualCopyField } from "@/app/(staff)/_shared/ManualCopyField";

// The signing link to copy by hand, when the browser refused to copy it. A dialog, so it outlives the menu it was asked from and
// wraps, which a table cell does not.
export function ManualLinkDialog({ name, url, onClose }: { name: string; url: string; onClose: () => void }) {
  return (
    <Dialog open onClose={onClose} label="Copy the signing link">
      <h2>Copy the signing link</h2>
      <div className="stack form-gap">
        <p>Your browser would not copy it. Copy the selected link for {name} yourself.</p>
        <ManualCopyField text={url} label={"Signing link for " + name} />
        <div className="acts">
          <Button type="button" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

"use client";

import { useActionState, useCallback, useMemo, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import { formatPageRange } from "@/server/vault/split/format-page-range";
import { rangesFromSplitPoints } from "@/server/vault/split/ranges-from-split-points";
import { splitVaultDocumentAction } from "../../actions/split-vault-document-action";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";
import { VaultFormMessage } from "./VaultFormMessage";
import { VaultSplitPicker } from "./VaultSplitPicker";

export interface VaultSplitButtonProps {
  documentId: string;
  fileName: string;
  pageCount: number;
  // Why this document cannot be split (not a PDF, one page, already split), or null when it can.
  blockedReason: string | null;
}

// "Split" in the document header: pick where to cut over the page thumbnails; each part becomes its own vault document.
export function VaultSplitButton({ documentId, fileName, pageCount, blockedReason }: VaultSplitButtonProps) {
  const [open, setOpen] = useState(false);
  const [cuts, setCuts] = useState<ReadonlySet<number>>(new Set());
  const [state, formAction, pending] = useActionState(splitVaultDocumentAction, IDLE_VAULT_STATE);
  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback((page: number) => {
    setCuts((current) => {
      const next = new Set(current);
      if (!next.delete(page)) next.add(page);
      return next;
    });
  }, []);
  const ranges = useMemo(() => rangesFromSplitPoints(pageCount, [...cuts]), [pageCount, cuts]);
  return (
    <>
      <Button icon="copy" onClick={() => setOpen(true)}>
        Split
      </Button>
      <Dialog open={open} onClose={close} label="Split document">
        <h2>Split {fileName}</h2>
        {blockedReason ? (
          <>
            <p className="mut">{blockedReason}</p>
            <div className="acts">
              <Button onClick={close}>Close</Button>
            </div>
          </>
        ) : (
          <form action={formAction} className="stack vault-form-tight">
            <p className="mut">Pick where to cut. Each part becomes a new document with the same company and category; this one stays and links to them.</p>
            <input type="hidden" name="documentId" value={documentId} />
            <input type="hidden" name="ranges" value={ranges.map(formatPageRange).join(",")} />
            <VaultSplitPicker pageCount={pageCount} cuts={cuts} ranges={ranges} onToggle={toggle} />
            <VaultFormMessage state={state} />
            <div className="acts">
              <Button onClick={close}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={pending || cuts.size === 0}>
                {cuts.size === 0 ? "Split" : "Split into " + countNoun(ranges.length, "document")}
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}

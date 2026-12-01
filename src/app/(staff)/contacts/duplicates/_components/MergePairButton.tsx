"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, useToast } from "@/components/ui";
import { MergeCompareDialog } from "../../_components/MergeCompareDialog";

export interface MergePairButtonProps {
  masterContactId: string;
  masterName: string;
  sourceContactId: string;
  sourceName: string;
  matchingReasons: readonly string[];
  /** Why the master record would stay, shown above the comparison. */
  keepReason: string;
}

// Merge on the duplicates list: opens the side-by-side comparison. The master is suggested, but the person chooses which record to keep.
// On success the list is refreshed.
export function MergePairButton({ masterContactId, sourceContactId, matchingReasons, keepReason }: MergePairButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="primary" onClick={() => setOpen(true)}>
        Merge
      </Button>
      {open ? (
        <MergeCompareDialog
          contactIds={[masterContactId, sourceContactId]}
          suggestedKeepId={masterContactId}
          suggestionReason={keepReason}
          matchingReasons={matchingReasons}
          onCancel={() => setOpen(false)}
          onMerged={() => {
            setOpen(false);
            toast("Merged. The audit log records both records");
            router.refresh();
          }}
        />
      ) : null}
    </>
  );
}

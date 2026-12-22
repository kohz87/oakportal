"use client";

import { useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, useToast } from "@/components/ui";
import { BackScopeContext } from "@/components/ui/back-scope-context";
import { forgetVisit } from "@/lib/surface/back-trail/forget-visit";
import { MergeCompareDialog } from "./MergeCompareDialog";

export interface MergeDuplicateButtonProps {
  masterContactId: string;
  masterName: string;
  sourceContactId: string;
  sourceName: string;
  matchingReasons: readonly string[];
}

// Merge on a contact's page: opens the side-by-side comparison, where the person chooses which record to keep.
// When the other record is kept, this page's contact is archived, so the person is taken to the kept record.
export function MergeDuplicateButton({ masterContactId, sourceContactId, matchingReasons }: MergeDuplicateButtonProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const scope = useContext(BackScopeContext);
  return (
    <>
      <Button size="sm" variant="primary" onClick={() => setOpen(true)}>
        Merge
      </Button>
      {open ? (
        <MergeCompareDialog
          contactIds={[masterContactId, sourceContactId]}
          matchingReasons={matchingReasons}
          onCancel={() => setOpen(false)}
          onMerged={(keptContactId) => {
            setOpen(false);
            toast("Merged. The audit log records both records");
            if (keptContactId === masterContactId) return;
            // This page's record is archived now: Back must not return to it.
            if (scope) forgetVisit(scope, "/contacts/" + masterContactId);
            router.push("/contacts/" + keptContactId);
          }}
        />
      ) : null}
    </>
  );
}

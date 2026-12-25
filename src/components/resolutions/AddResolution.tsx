"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { ResolutionItem } from "@/lib/templates/resolutions/resolution-list-schema";
import { newSectionId } from "@/lib/templates/sections/new-section-id";
import { ClausePicker, type LoadClauses } from "./ClausePicker";
import { ResolutionWordingForm } from "./ResolutionWordingForm";

export interface AddResolutionProps {
  loadClauses: LoadClauses;
  disabled?: boolean;
  onAdd: (item: ResolutionItem) => void;
}

const WAYS = [
  { value: "clause", label: "Standard clauses" },
  { value: "own", label: "Write your own" },
];

// "Add item": a resolution from a standard clause, or one in somebody's own words. The same clause can be added again, with answers of its own.
export function AddResolution({ loadClauses, disabled = false, onAdd }: AddResolutionProps) {
  const [open, setOpen] = useState(false);
  const [way, setWay] = useState("clause");
  const add = (item: ResolutionItem) => {
    setOpen(false);
    onAdd(item);
  };
  return (
    <>
      <Button icon="plus" disabled={disabled} onClick={() => (setWay("clause"), setOpen(true))}>
        Add item
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Add a resolution" keepWhenTyped={way === "clause"}>
        <h2>Add a resolution</h2>
        <SegmentedControl compact label="Where its wording comes from" items={WAYS} value={way} onChange={setWay} />
        {way === "clause" ? (
          <ClausePicker load={loadClauses} onPick={(clause) => add({ id: newSectionId(), kind: "PARTIAL", heading: clause.heading, partialId: clause.id })} />
        ) : (
          <ResolutionWordingForm heading="" body="" save="Add" onCancel={() => setOpen(false)} onSave={(heading, body) => add({ id: newSectionId(), kind: "CUSTOM", heading, body })} />
        )}
      </Dialog>
    </>
  );
}

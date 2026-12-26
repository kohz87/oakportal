"use client";

import { useState } from "react";
import { Dialog, SegmentedControl } from "@/components/ui";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { LibraryPicks, type LibraryPick } from "./LibraryPicks";
import type { NewSectionValues } from "@/lib/templates/library/new-section-values";
import { WriteSectionForm } from "./WriteSectionForm";

export interface AddSectionDialogProps {
  /** Drawn only while it is open, so it starts afresh each time. */
  place: "template" | "document";
  sections: readonly LibraryPick[];
  /** The reference names of those that are in it already. */
  used: ReadonlySet<string>;
  /** Adds them in this order and closes the dialog, or answers why not. */
  onPick: (names: string[]) => Promise<string | null>;
  /** Adds it, or answers why not when that takes a while. */
  onWrite: (values: NewSectionValues) => void | Promise<string | null>;
  onClose: () => void;
}

// "Add section" in a template or a document: tick some of the library, or write one that is only here.
export function AddSectionDialog({ place, sections, used, onPick, onWrite, onClose }: AddSectionDialogProps) {
  const [way, setWay] = useState(sections.length === 0 ? "own" : "library");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wait = async (added: Promise<string | null>) => {
    setBusy(true);
    setError(null);
    setError(await added);
    setBusy(false);
  };
  const write = (values: NewSectionValues) => {
    const added = onWrite(values);
    if (added) void wait(added);
  };
  return (
    <Dialog open onClose={onClose} label="Add section">
      <h2>Add section</h2>
      <SegmentedControl label="Where the section comes from" compact items={[{ value: "library", label: "From the library" }, { value: "own", label: "Write your own" }]} value={way} onChange={(next) => (setWay(next), setError(null))} />
      {error && way === "library" ? <p role="alert" className="form-error">{error}</p> : null}
      {way === "library" ? (
        <LibraryPicks sections={sections} used={used} usedWords={"In this " + place} busy={busy} onAdd={(names) => void wait(onPick(names))} onCancel={onClose} />
      ) : (
        // Scope of work says what a service covers, so it is a kind of the library only.
        <WriteSectionForm signatures={place === "template"} asksStart={place === "template"} without={[SECTION_KINDS.scope.category]} busy={busy} error={error} onAdd={write} onCancel={onClose} />
      )}
    </Dialog>
  );
}

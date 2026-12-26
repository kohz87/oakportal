"use client";

import { useState, useTransition } from "react";
import { ConfirmDialog, ListRow, MoreMenu, Pill } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { ConvertedSection } from "@/server/templates/word-section/convert-all-word-sections";
import { convertAllWordSectionsAction } from "../../actions/convert-all-word-sections-action";

// Convert all Word sections, in the "…" menu of the list: asks, converts each by itself, then lists how each went. It stays on the page when none are left, so the list can still be read.
export function ConvertAllSections({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<ConvertedSection[] | null>(null);
  const [pending, start] = useTransition();
  const convert = () =>
    start(async () => {
      setError(null);
      const result = await convertAllWordSectionsAction();
      if (result.ok) setDone(result.sections);
      else setError(result.error);
    });
  const close = () => {
    setOpen(false);
    setDone(null);
    setError(null);
  };
  const converted = done?.filter((section) => section.problem === null).length ?? 0;
  const title = done ? converted + " of " + countNoun(done.length, "Word section") + " converted" : "Convert " + countNoun(count, "Word section") + "?";
  return (
    <>
      {count > 0 ? (
        <MoreMenu label="More for sections">
          {(closeMenu) => (
            <button type="button" onClick={() => { closeMenu(); setOpen(true); }}>
              Convert all Word sections
            </button>
          )}
        </MoreMenu>
      ) : null}
      <ConfirmDialog open={open} title={title} confirmLabel={pending ? "Converting…" : "Convert all"} confirmHidden={done !== null} cancelLabel={done ? "Close" : "Cancel"} pending={pending} error={error} onConfirm={convert} onCancel={close}>
        {done ? (
          <div className="list">
            {done.map((section) => (
              <ListRow
                key={section.id}
                className="wide-text"
                title={section.name}
                subtitle={section.problem ?? (section.changes.length === 0 ? "Its Word version is in its history." : "Different from Word: " + section.changes.join(" "))}
                right={section.problem ? <Pill tone="amber">Still a Word file</Pill> : <Pill tone="green">Converted</Pill>}
              />
            ))}
          </div>
        ) : (
          <>
            <p>These sections came from Oakcloud as Word files. Each gets a new version you can edit here. Its Word version stays in its history: restore it to undo.</p>
            <p>One that can&apos;t be converted stays as it is, and you are told why. Templates and services that use the sections follow. Documents already made don&apos;t change.</p>
          </>
        )}
      </ConfirmDialog>
    </>
  );
}

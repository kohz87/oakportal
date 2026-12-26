"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { saveSectionAction } from "../actions/save-section-action";
import type { SectionValues } from "./section-values";

export type SectionFormInput = {
  id: string;
  /** What the page loaded: the draft when there is one. */
  loaded: SectionValues;
  hasDraft: boolean;
  /** The published version and the draft's save time the page loaded with; a save is refused if either has changed since. */
  version: number;
  draftSavedAt: string | null;
};

// What the person has changed on a section's page, and its two saves. The version and draft time a save carries are those of the words on screen: from the page when it opens or is reset, and from
// this form's own saves. A refresh for another reason must not give old words a newer version.
export function useSectionForm({ id, loaded, hasDraft, version, draftSavedAt }: SectionFormInput) {
  const [values, setValues] = useState(loaded);
  const [saved, setSaved] = useState(() => JSON.stringify(loaded));
  const [seen, setSeen] = useState({ version, draftSavedAt });
  const [error, setError] = useState<string | null>(null);
  const [resets, setResets] = useState(0);
  const [hadDraft, setHadDraft] = useState(hasDraft);
  // True from the start of a publish until the draft it replaces has gone from the page.
  const [publishing, setPublishing] = useState(false);
  const [pending, start] = useTransition();
  if (hadDraft !== hasDraft) {
    setHadDraft(hasDraft);
    // The draft was discarded: show the published section, so that the discarded words cannot be sent. After this form's own publish what is on screen stays.
    if (!hasDraft && !publishing) {
      setValues(loaded);
      setSaved(JSON.stringify(loaded));
      setSeen({ version, draftSavedAt });
      setError(null);
      setResets(resets + 1);
    }
    setPublishing(false);
  }
  const save = (intent: "draft" | "publish", onDone: () => void) => {
    // A second save while one is running would carry the old version and be refused.
    if (pending) return;
    setError(null);
    setPublishing(intent === "publish");
    start(async () => {
      let problem = "Couldn't reach the server. Check your connection and try again.";
      try {
        const result = await saveSectionAction({ id, intent, values, seen });
        if (result.ok && result.seen) {
          setSaved(JSON.stringify(values));
          setSeen(result.seen);
          if (!hasDraft) setPublishing(false);
          return onDone();
        }
        problem = result.error ?? "The section could not be saved.";
      } catch (err) {
        unstable_rethrow(err);
      }
      setPublishing(false);
      setError(problem);
    });
  };
  // The words of a section kept only as HTML, once the editor has read them: what the page opened with, not a change.
  const open = (contentJson: string) => {
    setValues((now) => ({ ...now, contentJson }));
    setSaved((was) => JSON.stringify({ ...(JSON.parse(was) as SectionValues), contentJson }));
  };
  return { values, open, set: (changes: Partial<SectionValues>) => setValues((now) => ({ ...now, ...changes })), dirty: JSON.stringify(values) !== saved, error, pending, resets, save };
}

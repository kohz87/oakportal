"use client";

import { useEffect, useRef, useState } from "react";
import { useSamePerson } from "@/app/(staff)/_shared/use-same-person";
import { isSameName } from "@/lib/contacts/is-same-name";
import { mergeSameSigners, type MergedSigners } from "../_lib/merge-same-signers";
import { partSameSigners } from "../_lib/part-same-signers";
import type { WizardControls } from "./wizard-controls";

// The question "Same person?" on step 2. A yes makes the two signers of that name one, who signs for both, and Undo makes them two again with their own fields. onChanged reads the company's people again. note: why two of the name are still
// in the list.
export function useSameSigners(ctl: WizardControls, onChanged: () => void) {
  // The answer takes a moment, so the list is changed as it is by then.
  const now = useRef(ctl);
  useEffect(() => {
    now.current = ctl;
  });
  const merged = useRef(new Map<string, MergedSigners>());
  const [note, setNote] = useState<string | null>(null);
  const put = (next: Pick<MergedSigners, "signers" | "fields"> | null) => {
    if (!next) return;
    now.current.update({ signers: next.signers });
    now.current.setFields(next.fields, false);
  };
  const same = useSamePerson(ctl.state.companyId, {
    envelopeId: ctl.state.envelopeId,
    onJoined: (joined) => {
      const { signers } = now.current.state;
      const next = mergeSameSigners(signers, now.current.latestFields(), joined);
      if (next) merged.current.set(joined.joinId, next);
      put(next);
      setNote(!next && signers.filter(({ name }) => isSameName(name, joined.name)).length > 1 ? joined.name + " is still in the list more than once, with other details. Remove the one who should not sign." : null);
      onChanged();
    },
    onUndone: (joinId) => {
      const was = merged.current.get(joinId);
      put(was ? partSameSigners(now.current.state.signers, now.current.latestFields(), was) : null);
      setNote(null);
      onChanged();
    },
  });
  return { same, note };
}

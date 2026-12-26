import { Field, TextInput } from "@/components/ui";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import type { DocumentAt } from "../_lib/document-at";
import { ownAnswers } from "../_lib/own-answers";
import { setResolutions } from "../_lib/set-resolutions";
import type { WizardState } from "../_lib/wizard-types";

export interface SetupSubjectProps {
  at: DocumentAt;
  /** The resolutions this document was read with. */
  read: ResolutionList;
  state: WizardState;
  change: (next: (now: WizardState) => WizardState) => WizardState;
}

// The line above the first resolution, for a template that has a place for one.
export function SetupSubject({ at, read, state, change }: SetupSubjectProps) {
  const { subject, items } = ownAnswers(state.own, at).resolutions ?? read;
  return (
    <Field label="Subject line">
      <TextInput value={subject} maxLength={300} placeholder="Nothing prints while this is empty" onChange={(event) => void change((now) => ({ ...now, own: setResolutions(now.own, at, { items, subject: event.target.value }) }))} />
    </Field>
  );
}

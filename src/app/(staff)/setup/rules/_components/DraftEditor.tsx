"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useState } from "react";
import { Button, Field, TextArea, TextInput, UnsavedChangesGuard } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { updateDraftAction } from "../actions/update-draft-action";
import { buildDraftDefinition } from "../_lib/build-draft-definition";
import { errorsUnder } from "../_lib/errors-under";
import { milestoneDraftFromStored, type StoredMilestone } from "../_lib/milestone-draft-from-stored";
import { parameterDraftFromStored, type StoredParameter } from "../_lib/parameter-draft-from-stored";
import type { RecurrenceDraft } from "../_lib/recurrence-draft";
import { recurrenceDraftOf } from "../_lib/recurrence-draft-of";
import { useMilestoneDrafts } from "../_lib/use-milestone-drafts";
import { useParameterDrafts } from "../_lib/use-parameter-drafts";
import { FormErrorList } from "./FormErrorList";
import { InlineErrors } from "./InlineErrors";
import { MilestoneEditor } from "./MilestoneEditor";
import { ParameterEditor } from "./ParameterEditor";
import { RecurrenceFields } from "./RecurrenceFields";

export interface DraftEditorProps {
  ruleId: string;
  code: string;
  name: string;
  description: string;
  draftRevision: number;
  recurrence: unknown;
  applicability: unknown;
  parameters: StoredParameter[];
  milestones: StoredMilestone[];
}

// The open draft of a rule. Edits stay in the form until Save draft; the server checks the revision and the whole definition.
export function DraftEditor(props: DraftEditorProps) {
  const [name, setName] = useState(props.name);
  const [description, setDescription] = useState(props.description);
  const [recurrence, setRecurrence] = useState<RecurrenceDraft>(() => recurrenceDraftOf(props.recurrence));
  const parameters = useParameterDrafts(props.parameters.map(parameterDraftFromStored));
  const milestones = useMilestoneDrafts(props.milestones.map(milestoneDraftFromStored));

  const built = buildDraftDefinition({
    code: props.code,
    name,
    description,
    recurrence,
    applicability: props.applicability,
    parameters: parameters.items,
    milestones: milestones.items,
  });
  // What is on screen, against what the last successful save sent (or what the page opened with).
  const typed = JSON.stringify([name, description, recurrence, parameters.items, milestones.items]);
  const [saved, setSaved] = useState(typed);
  const save = async (previous: ActionState, formData: FormData) => {
    const result = await updateDraftAction(previous, formData);
    if (result?.ok) setSaved(typed);
    return result;
  };
  const [state, formAction, pending] = useActionState<ActionState, FormData>(save, null);
  useSavedToast(state, "Draft saved");
  const serverErrors = state && !state.ok ? state.fieldErrors : {};
  const inline = (prefix: string) => [...errorsUnder(built.localErrors, prefix), ...errorsUnder(serverErrors, prefix)];
  const hasLocalErrors = Object.keys(built.localErrors).length > 0;

  return (
    <form action={formAction} onSubmit={(event) => { if (hasLocalErrors) event.preventDefault(); }} className="stack">
      <UnsavedChangesGuard dirty={saved !== typed} />
      <input type="hidden" name="ruleId" value={props.ruleId} />
      <input type="hidden" name="expectedDraftRevision" value={props.draftRevision} />
      <input type="hidden" name="definitionJson" value={JSON.stringify(built.definition)} />
      <Field label="Rule name">
        <TextInput value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Description">
        <TextArea rows={2} value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>
      <RecurrenceFields value={recurrence} onChange={setRecurrence} />
      <InlineErrors messages={inline("definition.recurrence.")} />
      <h3>Parameters</h3>
      <ParameterEditor
        items={parameters.items}
        onAdd={parameters.add}
        onUpdate={parameters.update}
        onRemove={parameters.remove}
        errorsFor={(index) => inline("definition.parameters." + index + ".")}
      />
      <h3>Milestones</h3>
      {milestones.items.map((item, index) => (
        <MilestoneEditor
          key={index}
          index={index}
          value={item}
          errors={inline("definition.milestones." + index + ".")}
          onChange={(next) => milestones.update(index, next)}
          onRemove={() => milestones.remove(index)}
        />
      ))}
      <div className="acts">
        <Button size="sm" icon="plus" onClick={milestones.add}>Add milestone</Button>
      </div>
      <FormErrorList state={state} inlinePrefixes={["definition.milestones.", "definition.parameters.", "definition.recurrence."]} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending || hasLocalErrors}>Save draft</Button>
      </div>
    </form>
  );
}

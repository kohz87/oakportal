"use client";

import { invalidBoxMessage } from "../_lib/invalid-box-message";
import { startTransition, useEffect, useRef, useState, type FormEvent } from "react";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { Button, FieldWarning } from "@/components/ui";
import type { FormActionState } from "../../../_lib/form-action-state";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { FieldSetup } from "../_lib/field-setup";
import { compatibleFieldTypes } from "@/server/forms/compatible-field-types";
import { useFieldSetup } from "../_lib/use-field-setup";
import { listRuleUsers } from "../_lib/list-rule-users";
import { FIELD_TYPE_LABEL } from "../../../_lib/field-type-label";
import { FieldConditionsEditor } from "./FieldConditionsEditor";
import { FieldGeneralFields } from "./FieldGeneralFields";
import { FieldLayoutFields } from "./FieldLayoutFields";
import { FieldMappingFields } from "./FieldMappingFields";
import { FieldSetupFields } from "./FieldSetupFields";
import { FieldPresetFields } from "./FieldPresetFields";
import { FieldRulesFields } from "./FieldRulesFields";
import type { FormPresetOption } from "./preset-option";

const LABEL_MISSING = "Give the question a label.";

export type FieldEditTab = "general" | "setup" | "conditions" | "mapping" | "options" | "rules";

export interface FieldEditFormProps {
  formId: string;
  field: EditableField;
  earlierFields: RuleSourceField[];
  /** Every question of the form, in order: the answer key note and the rule editor read them. */
  allFields: EditableField[];
  /** Responses or saved drafts exist, so the answer key and the answer shape cannot change. */
  hasAnswers: boolean;
  /** Setup only suits a question that takes an answer. */
  hasSetup: boolean;
  presets: FormPresetOption[];
  /** The tab on show. The others stay in the page, hidden, so what was typed in them is kept when the tab changes. */
  tab: FieldEditTab;
  onTab: (tab: FieldEditTab) => void;
  hasOptions: boolean;
  hasRules?: boolean;
  dateFields?: { key: string; label: string }[];
  /** The save, its last result and whether it is running: held by the drawer so a saved message outlives this form's reset. */
  formAction: (formData: FormData) => void;
  state: FormActionState;
  pending: boolean;
}

// One form for the whole question panel, with one Save, so nothing typed on one tab is lost by moving to another.
// The missing box is found here instead of by the browser's pop-up: its tab opens first, focus goes to it, and the message shows on the page
// (beside the Label box when that is the one missing, marked invalid and described by the message).
export function FieldEditForm({ formId, field, earlierFields, allFields, hasAnswers, hasSetup, presets, tab, onTab, hasOptions, hasRules = false, dateFields = [], formAction, state, pending }: FieldEditFormProps) {
  const [missing, setMissing] = useState<string | null>(null);
  const original: FieldSetup = field.setup ?? {
    hint: "",
    placeholder: "",
    helpTooltip: { enabled: false, mode: "hover", text: "" },
    hideLabel: false,
    readOnly: false,
    showOnSummary: false, nameCheckRequired: true,
    key: field.key,
    type: field.type,
    defaultValue: "",
    info: {
      inputType: null,
      body: "",
      url: "",
      caption: "",
      showInPdf: false,
      inlineCard: false,
      bare: false,
      stopsProgress: false,
      tint: null,
      faq: { defaultState: "collapsed", search: true, mainToggle: false, mainExpanded: false, items: [] },
    },
  };
  const { value: setup, update, patchJson } = useFieldSetup(original);
  const keyUsers = listRuleUsers(allFields.map((other) => ({ key: other.key, label: other.label, condition: other.conditionRaw })), field.key);
  const typeChoices = compatibleFieldTypes({
    type: field.type,
    inputType: field.inputType ?? null,
    hasAnswers,
    preselectedCount: (field.preselectedChoices?.length ?? 0) + (field.lockedChoices?.length ?? 0),
  }).map((value) => ({ value, label: FIELD_TYPE_LABEL[value] }));

  const labelMissing = missing === LABEL_MISSING;
  // Sent by hand: React clears a form whose action is a function when the action returns, also when the save was refused.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const bad = event.currentTarget.querySelector<HTMLInputElement>(":invalid");
    if (!bad) {
      setMissing(null);
      if (pending) return;
      const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
      startTransition(() => formAction(data));
      return;
    }
    setMissing(bad.name === "label" ? LABEL_MISSING : invalidBoxMessage(bad));
    const pane = bad.closest<HTMLElement>("[data-tab]")?.dataset.tab as FieldEditTab | undefined;
    if (pane) onTab(pane);
    requestAnimationFrame(() => bad.focus());
  };
  return (
    <form ref={formRef} method="post" onSubmit={save} onInput={() => setMissing(null)} noValidate className="stack">
      <input type="hidden" name="formId" value={formId} />
      <input type="hidden" name="fieldId" value={field.id} />
      <input type="hidden" name="seenVersion" value={field.version} />
      <input type="hidden" name="originalMapTo" value={field.mapTo ?? ""} />
      <input type="hidden" name="originalPresetId" value={field.linkedPresetId ?? ""} />
      {patchJson !== "" ? <input type="hidden" name="setupPatch" value={patchJson} /> : null}
      <div hidden={tab !== "general"} data-tab="general">
        <FieldGeneralFields field={field} setup={setup} onSetup={update} labelError={labelMissing ? missing : undefined} presets={presets} />
        <FieldLayoutFields field={field} />
      </div>
      {hasSetup ? (
        <div hidden={tab !== "setup"} data-tab="setup">
          <FieldSetupFields setup={setup} update={update} field={field} keyUsers={keyUsers} typeChoices={typeChoices} hasAnswers={hasAnswers} />
        </div>
      ) : null}
      <div hidden={tab !== "conditions"} data-tab="conditions">
        <FieldConditionsEditor field={field} earlierFields={earlierFields} formId={formId} />
        {state && !state.ok && state.fieldErrors?.condition?.[0] ? <FieldWarning>{state.fieldErrors.condition[0]}</FieldWarning> : null}
      </div>
      <div hidden={tab !== "mapping"} data-tab="mapping">
        <FieldMappingFields field={field} />
      </div>
      {hasOptions ? (
        <div hidden={tab !== "options"} data-tab="options">
          <FieldPresetFields field={field} presets={presets} />
        </div>
      ) : null}
      {hasRules ? (
        <div hidden={tab !== "rules"} data-tab="rules">
          <FieldRulesFields field={{ ...field, rules: field.rules ?? readFieldValidation({}) }} dateFields={dateFields} allFields={allFields} />
        </div>
      ) : null}
      {missing && !labelMissing ? (
        <p className="form-error full" role="alert">
          {missing}
        </p>
      ) : null}
      <FormError state={state} />
      {state?.ok && state.note ? (
        <p className="foot-note" role="status">
          {state.note}
        </p>
      ) : null}
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>
          Save question
        </Button>
      </div>
    </form>
  );
}

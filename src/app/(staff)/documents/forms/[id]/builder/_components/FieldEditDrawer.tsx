"use client";

import { useActionState, useRef, useState } from "react";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { Drawer, DrawerHead } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { saveFormFieldAction } from "../actions/save-form-field-action";
import type { FormActionState } from "../../../_lib/form-action-state";
import { CHOICE_TYPES } from "../../../_lib/field-type-label";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";
import { repeatMarkerLabel } from "../_lib/repeat-marker-label";
import { RepeatMarkerDrawerBody } from "./RepeatMarkerDrawerBody";
import { FieldEditForm, type FieldEditTab } from "./FieldEditForm";
import { FieldRowActions } from "./FieldRowActions";
import type { FormPresetOption } from "./preset-option";

export interface FieldEditDrawerProps {
  open: boolean;
  onClose: () => void;
  formId: string;
  field: EditableField | null;
  earlierFields: RuleSourceField[];
  allFields: EditableField[];
  hasAnswers: boolean;
  presets: FormPresetOption[];
  dateFields?: { key: string; label: string }[];
  isFirst: boolean;
  isLast: boolean;
}

// The drawer that edits one question, in tabs: wording, setup, conditions, the record mapping, and the option list for choice
// questions. All tabs belong to one form with one Save; move and remove sit under it.
export function FieldEditDrawer({ open, onClose, formId, field, earlierFields, allFields, hasAnswers, presets, dateFields = [], isFirst, isLast }: FieldEditDrawerProps) {
  const [tab, setTab] = useState<FieldEditTab>("general");
  // Held here, not in the form: the form starts again (new key) once the saved question changes, which would swallow the saved message.
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(saveFormFieldAction, null);
  // The wrapper outlives the form (re-keyed after a save), so the drawer hears that nothing is unsaved any more.
  const savedRef = useRef<HTMLDivElement>(null);
  useSavedToast(state, "Question saved", savedRef);
  if (!field) return null;
  if (repeatMarkerLabel(field)?.startsWith("Repeating section")) {
    return (
      <Drawer open={open} onClose={onClose} label={"Edit " + repeatMarkerLabel(field)}>
        <DrawerHead title={repeatMarkerLabel(field) ?? "Repeating section"} />
        <RepeatMarkerDrawerBody key={field.id} formId={formId} field={field} earlierFields={earlierFields} />
        <FieldRowActions formId={formId} fieldId={field.id} isFirst={isFirst} isLast={isLast} marker />
      </Drawer>
    );
  }
  const hasOptions = CHOICE_TYPES.includes(field.type);
  // Setup (hint, tooltip, key, type) suits a question that takes an answer; an information block has its editor on General.
  const hasSetup = !["PARAGRAPH", "PAGE_BREAK", "HTML"].includes(field.type);
  const tabs: { value: FieldEditTab; label: string }[] = [{ value: "general", label: "General" }];
  if (hasSetup) tabs.push({ value: "setup", label: "Setup" });
  tabs.push({ value: "conditions", label: "Conditions" }, { value: "mapping", label: "Record mapping" });
  if (hasOptions) tabs.push({ value: "options", label: "Options" });
  const hasRules = field.type === "SHORT_TEXT" || field.type === "LONG_TEXT" || field.type === "FILE_UPLOAD" || field.type === "DROPDOWN";
  if (hasRules) tabs.push({ value: "rules", label: "Rules" });
  // A new key once the saved question changes, so the form starts again from what was saved.
  const formKey = JSON.stringify([field.id, field.version, field.label, field.isRequired, field.choices, field.mapTo, field.presetId, field.linkedPresetId, field.optionDrafts, field.choiceSettings, field.condition, field.conditionRaw, field.conditionUnsupported, field.ruleSummary, field.setup, field.inputType, field.rules]);
  return (
    <Drawer open={open} onClose={onClose} label={"Edit " + (field.label ?? "question")}>
      <DrawerHead title={field.label ?? "Question"} />
      <Tabs items={tabs} value={tab} onChange={(value) => setTab(value as FieldEditTab)} label="Question settings" />
      <div ref={savedRef} className="frm-space">
        <FieldEditForm key={formKey} formId={formId} field={field} earlierFields={earlierFields} allFields={allFields} hasAnswers={hasAnswers} hasSetup={hasSetup} presets={presets} dateFields={dateFields} hasRules={hasRules} tab={tab} onTab={setTab} hasOptions={hasOptions} formAction={formAction} state={state} pending={pending} />
      </div>
      <FieldRowActions formId={formId} fieldId={field.id} isFirst={isFirst} isLast={isLast} />
    </Drawer>
  );
}

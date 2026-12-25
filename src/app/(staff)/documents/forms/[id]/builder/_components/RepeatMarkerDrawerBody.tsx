"use client";

import { useContext, useEffect, useRef } from "react";
import { SectionLabel } from "@/components/ui";
import { FORM_SAVED_EVENT } from "@/components/ui/form-saved-event";
import { DIALOG_DIRTY_EVENT } from "@/components/ui/mark-dialog-dirty";
import { ToastContext } from "@/components/ui/ToastContext";
import type { FormActionState } from "../../../_lib/form-action-state";
import { saveFormFieldAction } from "../actions/save-form-field-action";
import { saveRepeatSectionAction } from "../actions/save-repeat-section-action";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";
import { RepeatSectionForm } from "./RepeatSectionForm";
import { RepeatSectionRuleForm } from "./RepeatSectionRuleForm";

// What the drawer shows for a repeating section marker: the settings form and the show or hide rule on the start, a short note on the end.
// The questions between the two markers repeat for each entry the person adds.
// A save re-keys its form, which would swallow the form's own "saved" message, so this body says it: the toast, and (once neither form
// holds unsaved typing) the FORM_SAVED_EVENT that lets the drawer close without asking.
export function RepeatMarkerDrawerBody({ formId, field, earlierFields }: { formId: string; field: EditableField; earlierFields: RuleSourceField[] }) {
  const api = useContext(ToastContext);
  const root = useRef<HTMLDivElement>(null);
  const typed = useRef({ settings: false, rule: false });
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    // A form's own message would make the drawer forget the other form's typing too, so it stops here.
    const hold = (event: Event) => {
      if (event.target !== node) event.stopPropagation();
    };
    // Only the rule editor sends this (its Remove and All/Any buttons), so it is the rule form that now holds a change.
    const changed = () => {
      typed.current.rule = true;
    };
    node.addEventListener(FORM_SAVED_EVENT, hold);
    node.addEventListener(DIALOG_DIRTY_EVENT, changed);
    return () => {
      node.removeEventListener(FORM_SAVED_EVENT, hold);
      node.removeEventListener(DIALOG_DIRTY_EVENT, changed);
    };
  }, []);
  const telling = (form: "settings" | "rule", message: string, action: (previous: FormActionState, data: FormData) => Promise<FormActionState>) => async (previous: FormActionState, data: FormData) => {
    const result = await action(previous, data);
    if (result?.ok) {
      typed.current[form] = false;
      if (!typed.current.settings && !typed.current.rule) root.current?.dispatchEvent(new Event(FORM_SAVED_EVENT, { bubbles: true }));
      api?.toast(message);
    }
    return result;
  };
  const typedIn = (form: "settings" | "rule") => () => {
    typed.current[form] = true;
  };
  if (field.repeat) {
    return (
      <div className="stack frm-space" ref={root}>
        <div onInput={typedIn("settings")} onChange={typedIn("settings")}>
          <RepeatSectionForm key={"settings:" + JSON.stringify([field.id, field.repeat, field.label])} formId={formId} fieldId={field.id} version={field.version} title={field.label ?? ""} settings={field.repeat.settings} members={field.repeat.members} storedTotalKey={field.repeat.settings.total?.fieldKey ?? null} action={telling("settings", "Repeating section saved", saveRepeatSectionAction)} />
        </div>
        <SectionLabel>Show or hide this section</SectionLabel>
        <div onInput={typedIn("rule")} onChange={typedIn("rule")}>
          <RepeatSectionRuleForm key={"rule:" + JSON.stringify([field.id, field.condition, field.conditionRaw, field.ruleUneditable, field.conditionUnsupported])} formId={formId} field={field} earlierFields={earlierFields} action={telling("rule", "Rule saved", saveFormFieldAction)} />
        </div>
      </div>
    );
  }
  return <p className="foot-note">This is where the repeating section ends. The questions above it, back to its start, are asked again for each entry.</p>;
}

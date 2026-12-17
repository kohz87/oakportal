"use client";

import { useState } from "react";
import { Button, useToast } from "@/components/ui";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { saveWizardDraftAction } from "../actions/save-wizard-draft-action";
import type { WizardState } from "../_lib/wizard-types";

export interface SaveDraftButtonProps {
  state: WizardState;
  draftId: string | null;
  disabled?: boolean;
  onSaved: (id: string) => void;
}

// Saves the wizard's template, company, values and step as a draft the person can resume from the drafts list.
export function SaveDraftButton({ state, draftId, disabled, onSaved }: SaveDraftButtonProps) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    const sent = state;
    const { step, templateIds, companyIds, category, query, masterValues, personAnswers, people, pickedContacts } = sent;
    const result = await saveWizardDraftAction({ id: draftId ?? undefined, state: { step, templateIds, companyIds, category, query, masterValues, personAnswers, people, pickedContacts } });
    setSaving(false);
    if (result.ok) {
      onSaved(result.id);
      toast("Draft saved");
    } else {
      toast(actionFailureText(result) ?? result.error);
    }
  }
  return (
    <Button onClick={save} disabled={disabled || saving || state.templateIds.length === 0} title={state.templateIds.length === 0 ? "Add a template first, then save the draft." : undefined}>
      {saving ? "Saving..." : "Save draft"}
    </Button>
  );
}

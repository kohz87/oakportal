"use client";

import { useEffect, useState } from "react";
import { Field, SelectInput, TextArea, TextInput, type SelectOption } from "@/components/ui";
import type { StageSettingOptions } from "@/server/pipelines/load-stage-setting-options";
import { loadStageOptionsAction } from "../../actions/load-stage-options-action";
import { pickOptions } from "../../_lib/pick-options";
import { settingText } from "../../_lib/setting-text";

export interface StageSettingsFieldsProps {
  actionType: string;
  // The settings the stage has saved (its kept settings).
  saved: Record<string, unknown>;
}

// The settings fields for the new stage types (form, documents, approver, service, date, instruction). Other types show none.
export function StageSettingsFields({ actionType, saved }: StageSettingsFieldsProps) {
  const [options, setOptions] = useState<StageSettingOptions | null>(null);
  useEffect(() => {
    let live = true;
    void loadStageOptionsAction().then((loaded) => {
      if (live) setOptions(loaded);
    });
    return () => {
      live = false;
    };
  }, []);
  const choices = options ?? { forms: [], variants: [], members: [], roles: [] };
  if (actionType === "FORM_REQUEST") {
    return (
      <Field label="Form to send to the company's contact">
        <SelectInput name="cfg_formId" options={pickOptions(choices.forms, "Choose a form")} defaultValue={settingText(saved.formId)} />
      </Field>
    );
  }
  if (actionType === "DOCUMENT_REQUEST") {
    const items = Array.isArray(saved.items) ? saved.items.map(String).join("\n") : "";
    return (
      <>
        <Field label="Documents to ask for (one per line)">
          <TextArea name="cfg_items" rows={3} defaultValue={items} />
        </Field>
        <Field label="Message to the client (optional)">
          <TextInput name="cfg_message" maxLength={2000} defaultValue={settingText(saved.message)} />
        </Field>
      </>
    );
  }
  if (actionType === "APPROVAL") {
    const current = saved.approverUserId ? "user:" + settingText(saved.approverUserId) : saved.approverRoleId ? "role:" + settingText(saved.approverRoleId) : "";
    const approvers: SelectOption[] = [
      { value: "", label: "Choose an approver" },
      ...choices.members.map((member) => ({ value: "user:" + member.id, label: member.label })),
      ...choices.roles.map((role) => ({ value: "role:" + role.id, label: "Anyone with the role " + role.label })),
    ];
    return (
      <Field label="Approver (a member, or a role)">
        <SelectInput name="cfg_approver" options={approvers} defaultValue={current} />
      </Field>
    );
  }
  if (actionType === "CREATE_SERVICE") {
    return (
      <Field label="Service to create for the company">
        <SelectInput name="cfg_serviceVariantId" options={pickOptions(choices.variants, "Choose a service")} defaultValue={settingText(saved.serviceVariantId)} />
      </Field>
    );
  }
  if (actionType === "WAIT_UNTIL") {
    return (
      <>
        <Field label="Wait until">
          <SelectInput
            name="cfg_mode"
            options={[
              { value: "DATE", label: "A set date" },
              { value: "DUE_DATE", label: "The due date of the task's deadline" },
            ]}
            defaultValue={settingText(saved.mode) || "DATE"}
          />
        </Field>
        <Field label="Date (for a set date)">
          <TextInput name="cfg_date" type="date" defaultValue={settingText(saved.date)} />
        </Field>
        <Field label="Days after the due date (negative for before)">
          <TextInput name="cfg_offsetDays" inputMode="numeric" maxLength={4} defaultValue={typeof saved.offsetDays === "number" ? String(saved.offsetDays) : ""} />
        </Field>
      </>
    );
  }
  if (actionType === "AGENT_STEP") {
    return (
      <Field label="What Score should do (optional)">
        <TextInput name="cfg_instruction" maxLength={500} defaultValue={settingText(saved.instruction)} />
      </Field>
    );
  }
  return null;
}

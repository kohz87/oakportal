"use client";

import { useState } from "react";
import { SegmentedControl, TextInput, TogglePill } from "@/components/ui";

export interface FieldChoiceSettingsField {
  type: string;
  choiceLayout: "list" | "buttons";
  choiceInlineRight: boolean;
  choiceMinSelected: number | null;
  choiceAllowCustom: boolean;
}

// The choice settings a question type offers: layout and side-by-side (choice questions), a minimum (multiple choice) and a typed answer (dropdown).
export function FieldChoiceSettings({ field }: { field: FieldChoiceSettingsField }) {
  const [layout, setLayout] = useState<"list" | "buttons">(field.choiceLayout);
  const [minimum, setMinimum] = useState(field.choiceMinSelected === null ? "" : String(field.choiceMinSelected));
  const isChoice = field.type === "SINGLE_CHOICE" || field.type === "MULTIPLE_CHOICE";
  const isMultiple = field.type === "MULTIPLE_CHOICE";
  const isDropdown = field.type === "DROPDOWN";
  if (!isChoice && !isDropdown) return null;
  return (
    <fieldset className="frm-layout field-choice-settings">
      <legend>Choices</legend>
      <input type="hidden" name="choiceSettingsFor" value={field.type} />
      {isChoice ? (
        <>
          <input type="hidden" name="choiceLayout" value={layout} />
          <div className="field">
            <span id="choice-layout-label">Show choices as</span>
            <SegmentedControl
              label="Show choices as"
              items={[
                { value: "list", label: "List" },
                { value: "buttons", label: "Buttons" },
              ]}
              value={layout}
              onChange={(value) => setLayout(value === "buttons" ? "buttons" : "list")}
            />
          </div>
          <TogglePill name="choiceInlineRight" value="true" label="Show the choices on the right of the question" defaultChecked={field.choiceInlineRight} />
        </>
      ) : null}
      {isMultiple ? (
        <label className="field">
          Choose at least
          <TextInput
            name="choiceMinSelected"
            type="number"
            min={0}
            step={1}
            value={minimum}
            onChange={(event) => setMinimum(event.target.value)}
          />
        </label>
      ) : null}
      {isDropdown ? (
        <TogglePill name="choiceAllowCustom" value="true" label="Let people type their own answer" defaultChecked={field.choiceAllowCustom} />
      ) : null}
    </fieldset>
  );
}

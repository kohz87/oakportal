"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormSummary } from "@/app/(staff)/_shared/FormSummary";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { Button, Field, SelectInput, TextArea, TextInput, TogglePill } from "@/components/ui";
import { ensureBuiltInOptionListsAction } from "../../../actions/ensure-built-in-option-lists-action";
import { addFormFieldAction } from "../actions/add-form-field-action";
import type { FormPresetOption } from "./preset-option";
import type { FormActionState } from "../../../_lib/form-action-state";
import { CHOICE_TYPES, FIELD_TYPE_OPTIONS } from "../../../_lib/field-type-label";

const SHOWN_KEYS = ["type", "label", "choices", "presetId"];
// "Dropdown from a list" is a normal Dropdown linked to a saved option list, so it is not a question type of its own: it is saved as a Dropdown.
const FROM_LIST = "DROPDOWN_FROM_LIST";
const TYPE_CHOICES = FIELD_TYPE_OPTIONS.flatMap((option) => (option.value === "DROPDOWN" ? [option, { value: FROM_LIST, label: "Dropdown from a list" }] : [option]));

// Adds a question at the end of the form, or directly below the question it is opened from. Choices are read only for choice types. A missing label shows its message under the
// box (no browser pop-up), and the typed text stays after a refusal.
export function AddFieldForm({ formId, afterFieldId, presets, onClose }: { formId: string; afterFieldId?: string; presets: FormPresetOption[]; onClose: () => void }) {
  const { state, blocked, formProps } = useKeptForm<FormActionState>(addFormFieldAction, null, "Question added");
  const [type, setType] = useState("SHORT_TEXT");
  const fromList = type === FROM_LIST;
  const router = useRouter();
  const ensured = useRef(false);
  const [making, setMaking] = useState(false);
  // The refresh is part of the wait: "Getting the lists..." stays until the page has been read again with the new lists in it.
  const [reading, startReading] = useTransition();
  const preparing = making || reading;
  const [listsError, setListsError] = useState("");
  const [presetId, setPresetId] = useState("");
  const chosen = presets.find((preset) => preset.id === presetId);
  // The built-in lists (Countries, SSIC, ...) are made the first time someone asks for a list, then the page is read again so they show.
  useEffect(() => {
    if (!fromList || ensured.current) return;
    ensured.current = true;
    setMaking(true);
    setListsError("");
    const failed = (message: string) => {
      setMaking(false);
      // Choosing the option again tries once more.
      ensured.current = false;
      setListsError(message);
    };
    // A dropped connection rejects the call: it is treated like a refusal.
    ensureBuiltInOptionListsAction().then(
      (result) => {
        if (result?.ok) {
          setMaking(false);
          startReading(() => router.refresh());
        } else failed(result && !result.ok ? result.error : "The lists could not be made. Try again.");
      },
      () => failed("The lists could not be made. Try again."),
    );
  }, [fromList, router]);
  const labelErrorId = useId();
  // A saved question closes the dialog: the new question is in the list behind it.
  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="stack">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      <input type="hidden" name="formId" value={formId} />
      {fromList ? <input type="hidden" name="fromList" value="1" /> : null}
      {afterFieldId ? <input type="hidden" name="afterFieldId" value={afterFieldId} /> : null}
      <Field label="Question type">
        <input type="hidden" name="type" value={fromList ? "DROPDOWN" : type} />
        <SelectInput options={TYPE_CHOICES} value={type} onChange={(event) => setType(event.target.value)} />
        <FieldMessages name="type" messages={errors.type} />
      </Field>
      <Field label="Label">
        <TextInput
          name="label"
          required
          maxLength={1000}
          placeholder="For example: Full name"
          aria-invalid={errors.label?.length ? true : undefined}
          aria-describedby={errors.label?.length ? labelErrorId : undefined}
        />
        <FieldMessages id={labelErrorId} name="label" messages={errors.label} />
      </Field>
      <TogglePill name="isRequired" label="Required" />
      {fromList ? (
        <Field label="Option list">
          <SelectInput
            name="presetId"
            required
            options={[{ value: "", label: "Choose a list" }, ...presets.map((preset) => ({ value: preset.id, label: preset.name + " (" + preset.optionCount + ")" }))]}
            value={presetId}
            onChange={(event) => setPresetId(event.target.value)}
          />
          {chosen && chosen.optionCount === 0 ? (
            <p className="mut">{"This list has no items yet." + (chosen.builtInKey === "ssic" ? " Add them in Setup, SSIC codes." : "")}</p>
          ) : null}
          {preparing ? <p className="mut">Getting the lists...</p> : null}
          <FieldMessages name="presetId" messages={listsError ? [listsError] : errors.presetId} />
        </Field>
      ) : null}
      {!fromList && CHOICE_TYPES.some((choiceType) => choiceType === type) ? (
        <Field label={type === "DROPDOWN" ? "Choices, one per line" : "Choices, one per line (at least 2 different)"}>
          <TextArea name="choices" rows={3} />
          <FieldMessages name="choices" messages={errors.choices} />
        </Field>
      ) : null}
      <div className="acts">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Add question</Button>
      </div>
    </form>
  );
}

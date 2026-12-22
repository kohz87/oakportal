import type { FormFieldType } from "@/generated/prisma/enums";
import { useRef } from "react";
import { ID_NUMBER_KEPT_NOTE } from "@/lib/forms/id-number-kept-note";
import { CountedTextInput, Field, SegmentedControl, SelectInput, SectionLabel, TextArea, TextInput, TogglePill } from "@/components/ui";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import type { EditableField } from "../_lib/editable-field";
import type { FieldSetup } from "../_lib/field-setup";
import { HtmlOrSourceEditor } from "./HtmlOrSourceEditor";

export interface FieldSetupFieldsProps {
  setup: FieldSetup;
  update: (change: Partial<FieldSetup>) => void;
  field: EditableField;
  /** Plain labels of the other questions whose rules read this question's key. */
  keyUsers: string[];
  typeChoices: { value: FormFieldType; label: string }[];
  /** Responses or saved drafts exist, so the answer key is fixed. */
  hasAnswers: boolean;
}

// Types that take a placeholder (the text in an empty box).
const PLACEHOLDER_TYPES: readonly FormFieldType[] = ["SHORT_TEXT", "LONG_TEXT"];
// Types no client answers, so they cannot show on the summary.
const NOT_ANSWERABLE_TYPES: readonly FormFieldType[] = ["PARAGRAPH", "HTML", "PAGE_BREAK"];

// The Setup tab of a question: wording, help tooltip, behaviour, answer key and type. It keeps its own state in the parent's
// setup object; the parent posts only what changed, so nothing here saves by itself.
export function FieldSetupFields({ setup, update, field, keyUsers, typeChoices, hasAnswers }: FieldSetupFieldsProps) {
  const answerable = !NOT_ANSWERABLE_TYPES.includes(setup.type);
  const names = keyUsers.join(", ");
  const usersNote = keyUsers.length === 0 ? null : keyUsers.length === 1 ? `1 other question uses this key in its rule: ${names}` : `${keyUsers.length} other questions use this key in their rules: ${names}`;
  const tooltipOn = setup.helpTooltip.enabled;
  const clickMode = setup.helpTooltip.mode === "inline";
  // The way the help opens is picked with plain buttons, which send no input event, so the drawer is told there.
  const root = useRef<HTMLDivElement>(null);

  return (
    <div className="stack" ref={root}>
      <SectionLabel>Wording</SectionLabel>
      <Field label="Hint under the label">
        <CountedTextInput limit={500} value={setup.hint} onChange={(event) => update({ hint: event.target.value })} />
      </Field>
      {PLACEHOLDER_TYPES.includes(setup.type) ? (
        <Field label="Placeholder">
          <CountedTextInput limit={200} value={setup.placeholder} onChange={(event) => update({ placeholder: event.target.value })} />
        </Field>
      ) : null}

      <SectionLabel>Help</SectionLabel>
      <TogglePill label="Help tooltip" checked={tooltipOn} onChange={(enabled) => update({ helpTooltip: { ...setup.helpTooltip, enabled } })} />
      {tooltipOn ? (
        <>
          <SegmentedControl
            label="How the help opens"
            items={[
              { value: "hover", label: "Show on hover" },
              { value: "inline", label: "Show on click" },
            ]}
            value={clickMode ? "inline" : "hover"}
            onChange={(value) => {
              update({ helpTooltip: { ...setup.helpTooltip, mode: value === "inline" ? "inline" : "hover" } });
              if (root.current) markDialogDirty(root.current);
            }}
          />
          {clickMode ? (
            <div className="field">
              <span>Help text</span>
              <HtmlOrSourceEditor
                key="help-click"
                label="Help text"
                value={setup.helpTooltip.text}
                onChange={(html) => update({ helpTooltip: { ...setup.helpTooltip, text: html } })}
              />
            </div>
          ) : (
            <Field label="Help text">
              <TextArea rows={3} value={setup.helpTooltip.text} onChange={(event) => update({ helpTooltip: { ...setup.helpTooltip, text: event.target.value } })} />
            </Field>
          )}
        </>
      ) : null}

      {/* Outside Behaviour: it is a fact about the question, not the text of a switch. */}
      {field.isIdNumber ? (
        <>
          <SectionLabel>ID number</SectionLabel>
          <p className="foot-note">
            Someone returning to a saved form sees this. It cannot be changed: &quot;{ID_NUMBER_KEPT_NOTE}&quot;
          </p>
        </>
      ) : null}

      <SectionLabel>Behaviour</SectionLabel>
      {setup.type === "COMPANY_NAME_CHECK" ? (
        <TogglePill
          label="People must check the name before they go on"
          checked={setup.nameCheckRequired}
          description="What the check finds never stops them, and neither does a check that cannot be made."
          onChange={(nameCheckRequired) => update({ nameCheckRequired })}
        />
      ) : null}
      <TogglePill label="Hide label" checked={setup.hideLabel} onChange={(hideLabel) => update({ hideLabel })} />
      <TogglePill label="Read only" checked={setup.readOnly} onChange={(readOnly) => update({ readOnly })} />
      <TogglePill
        label="Show on summary"
        checked={answerable && setup.showOnSummary}
        disabled={!answerable}
        description={answerable ? "Shows the answers to this question as a column in the list of responses." : "Only questions that take an answer can be a column in the list of responses."}
        onChange={(showOnSummary) => update({ showOnSummary })}
      />

      <SectionLabel>Answer key</SectionLabel>
      <Field label="Answer key">
        <TextInput
          value={setup.key}
          maxLength={64}
          disabled={hasAnswers}
          aria-describedby={usersNote ? "setup-key-users" : undefined}
          onChange={(event) => update({ key: event.target.value })}
        />
      </Field>
      {usersNote ? (
        <p id="setup-key-users" className="foot-note">
          {usersNote}
        </p>
      ) : null}
      {hasAnswers ? (
        <p className="foot-note">Answers are already stored under this key. It cannot change while the form has responses or saved drafts.</p>
      ) : (
        <p className="foot-note">Lower case letters, numbers and underscores only. Capitals are not accepted.</p>
      )}

      <SectionLabel>Question type</SectionLabel>
      <Field label="Question type">
        <SelectInput
          value={setup.type}
          options={typeChoices}
          disabled={typeChoices.length < 2}
          onChange={(event) => {
            const next = typeChoices.find((choice) => choice.value === event.target.value);
            if (next) update({ type: next.value });
          }}
        />
      </Field>
      {typeChoices.length < 2 ? <p className="foot-note">Only this type can be used for this question.</p> : null}

      {field.type === "HIDDEN" ? (
        <Field label="Default value">
          <TextInput maxLength={500} value={setup.defaultValue} onChange={(event) => update({ defaultValue: event.target.value })} />
        </Field>
      ) : null}
    </div>
  );
}

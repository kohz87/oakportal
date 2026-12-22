import type { StoredChoiceAnswer } from "@/server/forms/choices/choice-answer-types";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { PublicFieldAria } from "./public-field-aria";
import { PublicChoiceOption } from "./PublicChoiceOption";
import { findChoiceEntry } from "./find-choice-entry";

export interface PublicFormChoiceControlProps {
  field: PublicFormField;
  /** The answer on the page: a stored value, a choice with its Other text and nested picks, or a list of these. */
  chosen: unknown;
  aria: PublicFieldAria;
  /** True when the page was opened from a saved draft, which can hold nothing ticked on purpose. */
  hasDraft?: boolean;
}

// Single choice (radio buttons) or multiple choice (check boxes), one box per option with its tooltip, Other box and nested
// choices. As a list, side by side or as buttons. The wrong-answer marks sit on the group (PublicFormFieldRow), not on each option; only the first
// option takes focus. Everything shows and posts with no script; script only hides a choice whose rule does not hold.
export function PublicFormChoiceControl({ field, chosen, aria, hasDraft: fromDraft = false }: PublicFormChoiceControlProps) {
  const multiple = field.type === "MULTIPLE_CHOICE";
  const layout = field.choice?.layout ?? "list";
  const minimum = multiple ? (field.choice?.minSelected ?? null) : null;
  const items: StoredChoiceAnswer[] = Array.isArray(chosen) ? chosen : chosen === undefined || chosen === null || chosen === "" ? [] : [chosen as StoredChoiceAnswer];
  const hasDraft = fromDraft || items.length > 0;
  return (
    <>
      <fieldset className={"fs pub-choice" + (layout === "buttons" ? " pub-choice-buttons" : layout === "row" ? " pub-choice-row" : "")}>
        {field.options.map((option, index) => (
          <PublicChoiceOption
            key={index + ":" + option.value}
            field={field}
            option={option}
            index={index}
            multiple={multiple}
            entry={findChoiceEntry(items, option.value)}
            hasDraft={hasDraft}
            draftLoaded={fromDraft}
            layout={layout}
            required={!multiple && field.isRequired && items.length === 0 && index === 0}
            autoFocus={index === 0 && aria.autoFocus === true}
            readOnly={field.isReadOnly}
          />
        ))}
      </fieldset>
      {minimum !== null ? <p className="foot-note">Choose at least {minimum}.</p> : null}
    </>
  );
}
